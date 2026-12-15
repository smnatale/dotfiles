import type { On } from "claude-code";
import { expect, mock, test } from "claude-code/testing";

import { fitCells, fitRow, imageNumbers, pngSize } from "./layout";

function pngHead(width: number, height: number): string {
  const bytes = new Uint8Array(33);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  const view = new DataView(bytes.buffer);
  view.setUint32(16, width);
  view.setUint32(20, height);
  return btoa(String.fromCharCode(...bytes));
}

const ran = (stdout: string) => ({
  value: { exitCode: 0, stdout, stderr: "", isStdoutTruncated: false, isStderrTruncated: false },
});
const entry = { size: 0, mtimeMs: 0, isLink: false };

const BAND = {
  plugin: "imageview",
  surface: "terminal",
  component: "AbovePrompt",
  requestId: "above-prompt",
  viewport: { columns: 120, rows: 40 },
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 20,
    bodyColumns: 120,
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const;

// A session run as uid 501 with no CLAUDE_CODE_TMPDIR, so the cache is under
// /tmp/claude-501/-work/<session>/images.
function session(on: On, id: string, draft: () => string) {
  on("session.start", () => ({ cwd: "/work" }));
  on("prompt.read", () => ({ value: { text: draft(), cursor: draft().length } }));
  on("env.get", () => ({ value: undefined }));
  on("session.id", () => ({ value: id }));
  on("ui.render", () => ({ type: "Text", props: {}, children: ["engine band"] }));
}

test("image numbers come from the draft, deduplicated, in order", () => {
  expect(imageNumbers("look [Image #2] and [Image #1] again [Image #2]")).toEqual([2, 1]);
  expect(imageNumbers("[Image 1] [image #3] #4")).toEqual([]);
});

test("PNG size is read from the IHDR header", () => {
  expect(pngSize(pngHead(1630, 632))).toEqual({ width: 1630, height: 632 });
  expect(pngSize(btoa("\xff\xd8\xff\xe0 this is a jpeg, not a png..."))).toBeNull();
});

test("thumbnails keep aspect ratio within the tile", () => {
  expect(fitCells({ width: 500, height: 500 })).toEqual({ columns: 12, rows: 6 });
  expect(fitCells({ width: 3000, height: 500 })).toEqual({ columns: 32, rows: 3 });
  expect(fitCells({ width: 100, height: 2000 })).toEqual({ columns: 4, rows: 6 });
});

test("a row of tiles shrinks to fit the band so it never scrolls", () => {
  const square = { width: 500, height: 500 };
  expect(fitRow([square], 20, 120)).toEqual([{ columns: 12, rows: 6 }]);
  // Border and label take 3 rows, so a 7-row band leaves 4 for the picture.
  expect(fitRow([square], 7, 120)).toEqual([{ columns: 8, rows: 4 }]);
  // Three 6-row squares need 3 * 14 + 2 = 44 columns; 40 forces 5 rows.
  expect(fitRow([square, square, square], 20, 40)).toEqual(Array(3).fill({ columns: 10, rows: 5 }));
});

test("a row too wide even at one row keeps the tiles that fit beside a +N label", () => {
  const square = { width: 500, height: 500 };
  expect(fitRow(Array(10).fill(square), 20, 36)).toEqual(Array(4).fill({ columns: 4, rows: 1 }));
  expect(fitRow([square], 3, 120)).toEqual([]);
});

test("a pasted image shows without another keystroke and clears when the draft does", async ($, on) => {
  const clock = mock.clock(on);
  const dir = "/tmp/claude-501/-work/sess-1/images";
  let draft = "see [Image #1] [Image #2]";
  session(on, "sess-1", () => draft);
  on("process.run", () => ran("501\n"));
  // Another project's folder and a stray file sit beside the one holding this session.
  on("fs.list", () => ({
    value: [
      { name: "-other", kind: "dir", ...entry },
      { name: "notes.txt", kind: "file", ...entry },
      { name: "-work", kind: "dir", ...entry },
    ],
  }));
  on("fs.exists", ($, e) => ({ value: e.path === dir || e.path === `${dir}/1.png` }));
  on("fs.read", () => ({ value: { base64: pngHead(800, 400) } }));

  await $.session.start({ surface: "terminal", isInteractive: true, cwd: "/work" });
  await clock.advance(200);

  const ui = await $.ui.mount(BAND);
  expect((await ui.find({ type: "Image" }))?.props).toMatchObject({
    source: { file: `${dir}/1.png`, format: "png" },
    columns: 24,
    rows: 6,
    alt: "[Image #1]",
  });
  // #2 has no cached file, so it gets a placeholder tile instead of a broken Image.
  expect(await ui.find({ type: "Text", text: "no preview" })).toBeDefined();
  await ui.unmount();

  draft = "";
  await clock.advance(200);
  const after = await $.ui.mount(BAND);
  expect(await after.find({ type: "Image" })).toBeUndefined();
  expect(await after.find({ type: "Text", text: "engine band" })).toBeDefined();
});

test("a tile with no preview is neither re-read nor redrawn on every poll", async ($, on) => {
  const clock = mock.clock(on);
  const dir = "/tmp/claude-501/-work/sess-2/images";
  let reads = 0;
  let writes = 0;
  session(on, "sess-2", () => "see [Image #1] [Image #2]");
  on("process.run", () => ran("501\n"));
  on("fs.list", () => ({ value: [{ name: "-work", kind: "dir", ...entry }] }));
  // #1 is a JPEG under a .png name; #2 was never cached.
  on("fs.exists", ($, e) => ({ value: e.path === dir || e.path === `${dir}/1.png` }));
  on("fs.read", () => {
    reads++;
    return { value: { base64: btoa("\xff\xd8\xff\xe0 this is a jpeg, not a png...") } };
  });
  on("state.set", ($, e, next) => {
    writes++;
    return next(e);
  });

  await $.session.start({ surface: "terminal", isInteractive: true, cwd: "/work" });
  await clock.advance(200);
  await clock.advance(200);
  await clock.advance(200);

  expect(reads).toBe(1);
  expect(writes).toBe(1);
});

test("tiles that don't fit become a +N label, and a band too short for one draws nothing", async ($, on) => {
  const clock = mock.clock(on);
  const draft = Array.from({ length: 10 }, (_, i) => `[Image #${i + 1}]`).join(" ");
  session(on, "sess-3", () => draft);
  on("process.run", () => ran("501\n"));
  on("fs.list", () => ({ value: [{ name: "-work", kind: "dir", ...entry }] }));
  on("fs.exists", () => ({ value: true }));
  on("fs.read", () => ({ value: { base64: pngHead(500, 500) } }));

  await $.session.start({ surface: "terminal", isInteractive: true, cwd: "/work" });
  await clock.advance(200);

  const narrow = await $.ui.mount({ ...BAND, props: { ...BAND.props, bodyColumns: 36 } });
  expect(await narrow.find({ type: "Text", text: "#4" })).toBeDefined();
  expect(await narrow.find({ type: "Text", text: "#5" })).toBeUndefined();
  expect(await narrow.find({ type: "Text", text: "+6" })).toBeDefined();
  await narrow.unmount();

  const short = await $.ui.mount({ ...BAND, props: { ...BAND.props, maxRows: 3 } });
  expect(await short.find({ type: "Image" })).toBeUndefined();
  expect(await short.find({ type: "Text", text: /^\+/ })).toBeUndefined();
  expect(await short.find({ type: "Text", text: "engine band" })).toBeDefined();
});

test("a file still too short to hold a PNG header is read again on the next poll", async ($, on) => {
  const clock = mock.clock(on);
  const dir = "/tmp/claude-501/-work/sess-4/images";
  let reads = 0;
  session(on, "sess-4", () => "see [Image #1]");
  on("process.run", () => ran("501\n"));
  on("fs.list", () => ({ value: [{ name: "-work", kind: "dir", ...entry }] }));
  on("fs.exists", () => ({ value: true }));
  // The first poll catches the file mid-write, after only 10 bytes.
  on("fs.read", () => ({
    value: { base64: reads++ === 0 ? pngHead(500, 500).slice(0, 16) : pngHead(500, 500) },
  }));

  await $.session.start({ surface: "terminal", isInteractive: true, cwd: "/work" });
  await clock.advance(200);
  await clock.advance(200);

  expect(reads).toBe(2);
  const ui = await $.ui.mount(BAND);
  expect((await ui.find({ type: "Image" }))?.props).toMatchObject({
    source: { file: `${dir}/1.png`, format: "png" },
  });
});

test("a webp paste is converted to PNG once and drawn from the converted file", async ($, on) => {
  const clock = mock.clock(on);
  const root = "/tmp/claude-501/-work/sess-5";
  const dir = `${root}/images`;
  const out = `${root}/imageview-1.png`;
  const converted = new Set<string>();
  const runs: (readonly string[])[] = [];
  session(on, "sess-5", () => "see [Image #1]");
  on("fs.list", ($, e) => ({
    value:
      e.path === dir
        ? [
            { name: "12.webp", kind: "file", ...entry },
            { name: "1.webp", kind: "file", ...entry },
          ]
        : [{ name: "-work", kind: "dir", ...entry }],
  }));
  on("fs.exists", ($, e) => ({ value: e.path === dir || converted.has(e.path) }));
  on("process.run", ($, e) => {
    if (e.argv[0] === "id") return ran("501\n");
    runs.push(e.argv);
    converted.add(e.argv.at(-1) ?? "");
    return ran("");
  });
  on("fs.read", () => ({ value: { base64: pngHead(800, 400) } }));

  await $.session.start({ surface: "terminal", isInteractive: true, cwd: "/work" });
  await clock.advance(200);
  await clock.advance(200);

  // Converted once (12.webp is not #1's file), then reused on the next poll.
  expect(runs).toEqual([["sips", "-s", "format", "png", "-Z", "800", `${dir}/1.webp`, "--out", out]]);
  const ui = await $.ui.mount(BAND);
  expect((await ui.find({ type: "Image" }))?.props).toMatchObject({
    source: { file: out, format: "png" },
    columns: 24,
    rows: 6,
  });
});

test("CLAUDE_CODE_TMPDIR is the base Claude Code nests its own folder in", async ($, on) => {
  const clock = mock.clock(on);
  const listed: string[] = [];
  on("session.start", () => ({ cwd: "/work" }));
  on("prompt.read", () => ({ value: { text: "see [Image #1]", cursor: 14 } }));
  on("env.get", ($, e) => ({ value: e.name === "CLAUDE_CODE_TMPDIR" ? "/scratch/" : undefined }));
  on("process.run", () => ran("501\n"));
  on("session.id", () => ({ value: "sess-tmp" }));
  on("fs.list", ($, e) => {
    listed.push(e.path);
    return { value: [] };
  });
  on("fs.exists", () => ({ value: false }));

  await $.session.start({ surface: "terminal", isInteractive: true, cwd: "/work" });
  await clock.advance(200);

  expect(listed[0]).toBe("/scratch/claude-501");
});
