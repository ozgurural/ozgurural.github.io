// frame-budget.cpp
//
// Does a model that fits the frame on average keep every frame on time?
// A loop has to finish sixty frames a second. A small neural network, sized to
// take about half a frame on a quiet machine, gives it advice. Two designs:
//
//   waits    every frame runs the network and uses its answer
//   never    the network runs on a thread of its own; a frame takes the newest
//            answer if it is at most 50 ms old, and a backup if it is not
//
// Each is timed on a quiet machine and beside other work, and with ordinary and
// real-time priority for the loop. The network's own thread always has ordinary
// priority. The weights are random: how long a dense layer takes does not depend
// on what it has learned.
//
//   macOS   clang++ -O3 -ffast-math -std=c++17 frame-budget.cpp -o frame-budget
//   Linux   g++ -O3 -march=native -ffast-math -std=c++17 -pthread frame-budget.cpp -o frame-budget
//   run     ./frame-budget [seconds per case = 20] [repeats = 5] [threads of other work = 8] [file for every frame]
#include <algorithm>
#include <atomic>
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <memory>
#include <mutex>
#include <random>
#include <thread>
#include <vector>
#ifdef __APPLE__
#include <mach/mach.h>
#include <mach/mach_time.h>
#include <pthread.h>
#else
#include <pthread.h>
#include <sched.h>
#endif

using Clock = std::chrono::steady_clock;
using Ms = std::chrono::duration<double, std::milli>;
static double ms(Clock::duration d) { return Ms(d).count(); }

constexpr double FRAME = 1000.0 / 60, MAX_AGE = 50, OWN_WORK = 1;   // milliseconds
constexpr int WIDTH = 2048, ROWS = 4;                                // of the network

// ---------------------------------------------------------------- the network
struct Network {
  std::vector<std::vector<float>> layers;
  explicit Network(int depth) {
    std::mt19937 r(7);
    std::normal_distribution<float> n(0, 1.0f / 45);
    for (int i = 0; i < depth; i++) {
      layers.emplace_back(size_t(WIDTH) * WIDTH);
      for (float &w : layers.back()) w = n(r);
    }
  }
  // ROWS vectors through every layer, one thread, a ReLU after each layer
  float run(float input) const {
    thread_local std::vector<float> x(ROWS * WIDTH), y(ROWS * WIDTH);
    for (int i = 0; i < ROWS * WIDTH; i++) x[i] = input + 0.001f * float(i % 97);
    for (const auto &w : layers) {
      std::fill(y.begin(), y.end(), 0.0f);
      for (int k = 0; k < WIDTH; k++) {
        const float *row = &w[size_t(k) * WIDTH];
        for (int s = 0; s < ROWS; s++) {
          const float a = x[s * WIDTH + k];
          float *out = &y[s * WIDTH];
          for (int j = 0; j < WIDTH; j++) out[j] += a * row[j];
        }
      }
      for (float &v : y) v = v > 0 ? std::min(v, 10.0f) : 0;
      std::swap(x, y);
    }
    return x[0] + x[WIDTH];
  }
};

// ---------------------------------------------------- the loop's own thread
// What a real loop would ask for: priority over ordinary work.
static void real_time_priority() {
#ifdef __APPLE__
  mach_timebase_info_data_t tb;
  mach_timebase_info(&tb);
  auto ticks = [&](double t) { return uint32_t(t * 1e6 * tb.denom / tb.numer); };
  thread_time_constraint_policy_data_t p{ticks(FRAME), ticks(FRAME * 0.6), ticks(FRAME * 0.95), 1};
  if (thread_policy_set(pthread_mach_thread_np(pthread_self()), THREAD_TIME_CONSTRAINT_POLICY,
                        thread_policy_t(&p), THREAD_TIME_CONSTRAINT_POLICY_COUNT) != KERN_SUCCESS)
    fprintf(stderr, "no real-time priority\n");
#else
  sched_param p{};
  p.sched_priority = 50;
  if (pthread_setschedparam(pthread_self(), SCHED_FIFO, &p)) fprintf(stderr, "no real-time priority (needs root)\n");
#endif
}
static void wait_until(Clock::time_point t) {
#ifdef __APPLE__
  mach_timebase_info_data_t tb;
  mach_timebase_info(&tb);
  const double left = ms(t - Clock::now());
  if (left > 0) mach_wait_until(mach_absolute_time() + uint64_t(left * 1e6 * tb.denom / tb.numer));
#else
  std::this_thread::sleep_until(t);
#endif
}

// ------------------------------------------------------------- other work
// Threads that do arithmetic over more memory than the caches hold.
struct OtherWork {
  std::atomic<bool> stop{false};
  std::vector<std::thread> threads;
  explicit OtherWork(int n) {
    for (int i = 0; i < n; i++)
      threads.emplace_back([this] {
        std::vector<float> a(8 << 20, 1.0f);
        while (!stop)
          for (size_t j = 0; j < a.size() && !(j % 65536 == 0 && stop); j++) a[j] = a[j] * 0.999f + 0.001f;
      });
  }
  ~OtherWork() {
    stop = true;
    for (auto &t : threads) t.join();
  }
};

struct Result {
  std::vector<double> model, finish, age;
  int late = 0, run = 0, longest = 0, backup = 0;
};
static double at(std::vector<double> v, double q) {
  if (v.empty()) return 0;
  std::sort(v.begin(), v.end());
  return v[std::min(v.size() - 1, size_t(q * double(v.size())))];
}

static Result drive(const Network &net, bool waits, bool priority, double seconds, std::vector<double> *trace) {
  Result r;
  const int warm = 120, frames = warm + int(seconds * 60);            // the first two seconds are not counted
  struct Answer { float value = 0; Clock::time_point seen; bool any = false; } newest;
  std::mutex lock;
  std::atomic<bool> stop{false};
  std::vector<double> worker_times;
  std::thread worker;
  if (!waits)
    worker = std::thread([&] {
      while (!stop) {
        const auto seen = Clock::now();                    // the moment the observation was made
        const float v = net.run(0.5f);
        const auto done = Clock::now();
        worker_times.push_back(ms(done - seen));
        std::lock_guard<std::mutex> g(lock);
        newest = {v, seen, true};
      }
    });
  std::thread loop([&] {
    if (priority) real_time_priority();
    volatile float sink = 0;
    const auto start = Clock::now() + std::chrono::milliseconds(300);
    for (int i = 0; i < frames; i++) {
      const auto due = start + std::chrono::duration_cast<Clock::duration>(Ms(i * FRAME));
      wait_until(due);
      if (waits) {
        const auto t = Clock::now();
        sink = net.run(0.5f);
        if (i >= warm) r.model.push_back(ms(Clock::now() - t));
      } else {
        Answer a;
        { std::lock_guard<std::mutex> g(lock); a = newest; }
        const double age = a.any ? ms(Clock::now() - a.seen) : 1e9;
        if (age <= MAX_AGE) { sink = a.value; if (i >= warm) r.age.push_back(age); } else if (i >= warm) r.backup++;
      }
      const auto own = Clock::now();                       // the loop's own work, the same in both designs
      while (ms(Clock::now() - own) < OWN_WORK) sink = sink * 0.5f + 1;
      const double finish = ms(Clock::now() - due);
      if (i < warm) continue;
      if (trace) trace->push_back(finish);
      r.finish.push_back(finish);
      if (finish > FRAME) { r.late++; r.longest = std::max(r.longest, ++r.run); } else r.run = 0;
    }
  });
  loop.join();
  stop = true;
  if (worker.joinable()) worker.join();
  if (!waits) r.model = worker_times;
  return r;
}

int main(int argc, char **argv) {
  const double seconds = argc > 1 ? atof(argv[1]) : 20;
  const int repeats = argc > 2 ? atoi(argv[2]) : 5, others = argc > 3 ? atoi(argv[3]) : 8;
  FILE *raw = argc > 4 ? fopen(argv[4], "w") : nullptr;                // every frame, for a chart

  // as many layers as take half a frame here, so that the average looks comfortable anywhere
  int depth = 1;
  for (double t = 0; depth < 64; depth++) {
    Network probe(depth);
    probe.run(0.5f);
    std::vector<double> v;
    for (int i = 0; i < 40; i++) { const auto s = Clock::now(); probe.run(0.5f); v.push_back(ms(Clock::now() - s)); }
    if ((t = at(v, 0.5)) >= FRAME / 2 - 0.4) break;
  }
  Network net(depth);
  printf("%d layers, %.1f million weights, %.0f million multiply-adds per answer\n", depth,
         depth * double(WIDTH) * WIDTH / 1e6, depth * double(WIDTH) * WIDTH * ROWS / 1e6);
  printf("%.0f s per case, frame %.2f ms, answers up to %.0f ms old, %d threads of other work\n\n", seconds, FRAME, MAX_AGE, others);
  printf("run design priority  machine frames | model ms: median   mean    99%%    max | late frames  in a row  worst frame | backup  answer age: median   99%%\n");
  for (int k = 1; k <= repeats; k++)
    for (int busy = 0; busy < 2; busy++)
      for (int priority = 0; priority < 2; priority++)
        for (int waits = 1; waits >= 0; waits--) {
          Result r;
          std::vector<double> trace;
          {
            std::unique_ptr<OtherWork> w(busy ? new OtherWork(others) : nullptr);
            r = drive(net, waits, priority, seconds, &trace);
          }
          double sum = 0;
          for (double v : r.model) sum += v;
          printf("%3d %-6s %-9s %-7s %6zu | %16.2f %6.2f %6.2f %6.2f | %11d %9d %12.2f | %6d %19.2f %6.2f\n", k, waits ? "waits" : "never", priority ? "real-time" : "ordinary", busy ? "busy" : "quiet",
                 r.finish.size(), at(r.model, .5), sum / double(std::max<size_t>(1, r.model.size())), at(r.model, .99), at(r.model, 1), r.late, r.longest, at(r.finish, 1), r.backup, at(r.age, .5), at(r.age, .99));
          fflush(stdout);
          if (raw) for (size_t i = 0; i < trace.size(); i++) fprintf(raw, "%d,%s,%s,%s,%zu,%.3f\n", k, waits ? "waits" : "never", priority ? "real-time" : "ordinary", busy ? "busy" : "quiet", i, trace[i]);
        }
  if (raw) fclose(raw);
}
