const assert = require('node:assert/strict');
const puppeteer = require('puppeteer');

const base = process.env.FILM_BASE || 'http://localhost:4000';
const tests = [];

function test(name, run) {
    tests.push({ name, run });
}

async function openPage(browser, viewport, reducedMotion = 'no-preference') {
    const page = await browser.newPage();
    await page.setViewport(viewport);
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: reducedMotion }]);
    await page.goto(`${base}/enterprise-ai-architecture.html`, { waitUntil: 'networkidle0' });
    await page.waitForSelector('.arch-node[data-arch-node="task-agent"]');
    return page;
}

test('both model branches and their labels remain visible', async browser => {
    const page = await openPage(browser, { width: 1440, height: 900 });
    try {
        const result = await page.evaluate(() => {
            const local = document.querySelector('.arch-node[data-arch-node="local-llm"]');
            const hosted = document.querySelector('.arch-node[data-arch-node="api-llm"]');
            const localLabel = document.querySelector('.arch-conn-label[data-conn-key="sanitizer-local-llm"]');
            const hostedLabel = document.querySelector('.arch-conn-label[data-conn-key="sanitizer-api-llm"]');
            return {
                localDimmed: local.classList.contains('dimmed'),
                hostedDimmed: hosted.classList.contains('dimmed'),
                localLabelOpacity: Number(getComputedStyle(localLabel).opacity),
                hostedLabelOpacity: Number(getComputedStyle(hostedLabel).opacity),
                localLabel: localLabel.textContent.trim(),
                hostedLabel: hostedLabel.textContent.trim()
            };
        });
        assert.equal(result.localDimmed, false, 'the restricted branch must stay visible');
        assert.equal(result.hostedDimmed, false, 'the public branch must stay visible');
        assert.ok(result.localLabelOpacity > 0.5, 'the restricted branch label must be readable');
        assert.ok(result.hostedLabelOpacity > 0.5, 'the public branch label must be readable');
        assert.match(result.localLabel, /restricted/i);
        assert.match(result.hostedLabel, /public/i);
    } finally {
        await page.close();
    }
});

test('branch labels stay clear of the data packet path', async browser => {
    const page = await openPage(browser, { width: 1440, height: 900 });
    try {
        const offsets = await page.evaluate(() => [
            'sanitizer-local-llm',
            'sanitizer-api-llm'
        ].map(key => Number(document.querySelector(`.arch-conn-label[data-conn-key="${key}"]`).getAttribute('dy'))));
        assert.ok(offsets.every(offset => offset <= -12), `branch labels must sit above the packet path: ${JSON.stringify(offsets)}`);
    } finally {
        await page.close();
    }
});

test('question nodes expose stable steps and plain-language captions', async browser => {
    const page = await openPage(browser, { width: 1440, height: 900 });
    try {
        const result = await page.evaluate(() => ({
            firstStep: document.querySelector('.arch-node[data-arch-node="task-agent"] .arch-node-step')?.textContent.trim(),
            firstCaption: document.querySelector('.arch-node[data-arch-node="task-agent"] .arch-node-caption')?.textContent.trim(),
            boundaryCaption: document.querySelector('.arch-node[data-arch-node="sanitizer"] .arch-node-caption')?.textContent.trim(),
            captions: [...document.querySelectorAll('.arch-node.on-path .arch-node-caption')].map(node => node.textContent.trim())
        }));
        assert.equal(result.firstStep, '01', 'the first visible step must be numbered 01');
        assert.ok(result.firstCaption, 'the question node needs a plain-language caption');
        assert.match(result.boundaryCaption, /public|restricted/i, 'the boundary must state the decision it makes');
        assert.ok(result.captions.every(Boolean), 'every active node needs a caption');
    } finally {
        await page.close();
    }
});

test('scenario changes keep the alternate branch as a visible reference', async browser => {
    const page = await openPage(browser, { width: 1440, height: 900 });
    try {
        await page.click('.arch-scenario-pill[data-scenario-key="ask-restricted"]');
        const result = await page.evaluate(() => ({
            localOnPath: document.querySelector('.arch-node[data-arch-node="local-llm"]').classList.contains('on-path'),
            hostedDimmed: document.querySelector('.arch-node[data-arch-node="api-llm"]').classList.contains('dimmed'),
            hostedReference: document.querySelector('.arch-node[data-arch-node="api-llm"]').classList.contains('reference-node')
        }));
        assert.equal(result.localOnPath, true);
        assert.equal(result.hostedDimmed, false);
        assert.equal(result.hostedReference, true);
    } finally {
        await page.close();
    }
});

test('the inactive model exit label stays quiet without hiding the branch', async browser => {
    const page = await openPage(browser, { width: 1440, height: 900 });
    try {
        const result = await page.evaluate(() => ({
            labelOpacity: Number(getComputedStyle(document.querySelector('.arch-conn-label[data-conn-key="local-llm-reviewer"]')).opacity),
            branchOpacity: Number(getComputedStyle(document.querySelector('.arch-conn[data-conn-key="sanitizer-local-llm"]')).opacity),
            nodeOpacity: Number(getComputedStyle(document.querySelector('.arch-node[data-arch-node="local-llm"]')).opacity)
        }));
        assert.ok(result.labelOpacity <= 0.05, 'the inactive exit label must not compete with the active route');
        assert.ok(result.branchOpacity > 0.5, 'the alternate branch must remain visible');
        assert.ok(result.nodeOpacity > 0.7, 'the alternate destination must remain readable');
    } finally {
        await page.close();
    }
});

test('mobile scenario changes reset the horizontal diagram position', async browser => {
    const page = await openPage(browser, { width: 390, height: 844 });
    try {
        await page.evaluate(() => { document.querySelector('#arch-diagram-wrap-el').scrollLeft = 500; });
        await page.click('.arch-scenario-pill[data-scenario-key="ask-restricted"]');
        const scrollLeft = await page.$eval('#arch-diagram-wrap-el', wrap => wrap.scrollLeft);
        assert.equal(scrollLeft, 0, 'a new scenario must begin at the first visible node');
    } finally {
        await page.close();
    }
});

test('normal motion uses one packet and no independent SMIL loops', async browser => {
    const page = await openPage(browser, { width: 1440, height: 900 });
    try {
        const result = await page.evaluate(() => ({
            smil: document.querySelectorAll('animateMotion').length,
            packets: document.querySelectorAll('.arch-flow-packet').length,
            trails: document.querySelectorAll('.arch-flow-trail').length
        }));
        assert.equal(result.smil, 0, 'the flow must not use independent SMIL loops');
        assert.equal(result.packets, 1, 'the flow must render exactly one data packet');
        assert.equal(result.trails, 1, 'the flow must render one synchronized trail');
    } finally {
        await page.close();
    }
});

test('flow seek is deterministic from start to ledger and back', async browser => {
    const page = await openPage(browser, { width: 1440, height: 900 });
    try {
        const result = await page.evaluate(() => {
            if (!window.ArchitectureFlow) throw new Error('ArchitectureFlow API missing');
            const flow = window.ArchitectureFlow;
            flow.pause();
            flow.seek(0);
            const start = document.querySelector('.arch-node.active')?.dataset.archNode;
            flow.seek(flow.duration);
            const end = document.querySelector('.arch-node.active')?.dataset.archNode;
            flow.seek(0);
            const replay = document.querySelector('.arch-node.active')?.dataset.archNode;
            return { start, end, replay };
        });
        assert.equal(result.start, 'task-agent', 'seek(0) must activate the question node');
        assert.equal(result.end, 'audit-log', 'seek(duration) must activate the ledger node');
        assert.equal(result.replay, result.start, 'seeking backwards must restore the same state');
    } finally {
        await page.close();
    }
});

test('play, pause and replay control one shared clock', async browser => {
    const page = await openPage(browser, { width: 1440, height: 900 });
    try {
        await page.evaluate(() => window.ArchitectureFlow?.pause());
        await page.click('#arch-tour-btn');
        assert.equal(await page.evaluate(() => window.ArchitectureFlow.playing), true);
        await page.click('#arch-tour-btn');
        assert.equal(await page.evaluate(() => window.ArchitectureFlow.playing), false);
        await page.evaluate(() => window.ArchitectureFlow.seek(window.ArchitectureFlow.duration));
        assert.match(await page.$eval('#arch-tour-btn-label', node => node.textContent), /replay/i);
    } finally {
        await page.close();
    }
});

test('mobile contains page overflow and explains the horizontal diagram', async browser => {
    const page = await openPage(browser, { width: 390, height: 844 });
    try {
        const result = await page.evaluate(() => {
            const wrap = document.querySelector('#arch-diagram-wrap-el');
            const canvas = document.querySelector('#arch-canvas');
            const first = document.querySelector('.arch-node[data-arch-node="task-agent"]');
            const hint = document.querySelector('.arch-diagram-hint');
            const wrapRect = wrap.getBoundingClientRect();
            const firstRect = first.getBoundingClientRect();
            return {
                pageWidth: document.documentElement.scrollWidth,
                viewportWidth: window.innerWidth,
                canvasScrollable: canvas.scrollWidth > wrap.clientWidth,
                hintVisible: hint && getComputedStyle(hint).display !== 'none',
                firstVisible: firstRect.left >= wrapRect.left - 1 && firstRect.right <= wrapRect.right + 1
            };
        });
        assert.ok(result.pageWidth <= result.viewportWidth + 1, 'the page must not scroll sideways');
        assert.equal(result.canvasScrollable, true, 'the readable diagram may scroll inside its frame');
        assert.equal(result.hintVisible, true, 'mobile readers need a swipe hint');
        assert.equal(result.firstVisible, true, 'the flow must begin inside the visible frame');
    } finally {
        await page.close();
    }
});

test('mobile diagram controls meet the 44 pixel touch target', async browser => {
    const page = await openPage(browser, { width: 390, height: 844 });
    try {
        const targets = await page.evaluate(() => [
            ...document.querySelectorAll('.arch-scenario-pill, .arch-phase, .arch-node, #arch-tour-btn, .arch-step-btn')
        ].map(element => {
            const rect = element.getBoundingClientRect();
            return {
                name: element.dataset.archNode || element.dataset.scenarioKey || element.dataset.phase || element.id || element.className,
                width: rect.width,
                height: rect.height
            };
        }).filter(target => target.width > 0 && target.height > 0));
        const tooSmall = targets.filter(target => target.width < 44 || target.height < 44);
        assert.deepEqual(tooSmall, [], `touch targets below 44px: ${JSON.stringify(tooSmall)}`);
    } finally {
        await page.close();
    }
});

test('reduced motion removes autonomous animation and SMIL', async browser => {
    const page = await openPage(browser, { width: 1440, height: 900 }, 'reduce');
    try {
        const result = await page.evaluate(() => ({
            hasSmil: document.querySelectorAll('animateMotion').length > 0,
            playing: window.ArchitectureFlow?.playing,
            nodeAnimation: getComputedStyle(document.querySelector('.arch-node')).animationName
        }));
        assert.equal(result.hasSmil, false);
        assert.equal(result.playing, false);
        assert.equal(result.nodeAnimation, 'none');
    } finally {
        await page.close();
    }
});

(async () => {
    const browser = await puppeteer.launch({ headless: true });
    let failures = 0;
    try {
        for (const { name, run } of tests) {
            try {
                await run(browser);
                console.log(`PASS ${name}`);
            } catch (error) {
                failures += 1;
                console.error(`FAIL ${name}: ${error.message}`);
            }
        }
    } finally {
        await browser.close();
    }
    console.log(`${tests.length - failures}/${tests.length} architecture checks passed`);
    if (failures) process.exitCode = 1;
})().catch(error => {
    console.error(`FAIL ${error.stack || error.message}`);
    process.exitCode = 1;
});
