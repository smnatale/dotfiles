// Ported from jarrodwatts/claude-image-view (MIT), see ../LICENSE. Real pictures
// only: the half-block fallback and its PNG decoder are left out.
import { atom, read, update } from "claude-code";
import type { EngineInterface, Register } from "claude-code";

import type { PastedImage } from "../types";
import { fitRow, imageNumbers, pngSize } from "./layout";
import type { Size } from "./layout";

// Pasting an image raises no prompt.edit (the tag only shows on the next
// keystroke), so the draft is polled instead.
const POLL_MS = 200;

const images = atom({ plugin: "imageview", key: "images" } as const, [], {
  shape: "images-1",
});

let found: { sessionId: string; dir: string } | undefined;
// The image numbers last drawn, so an unchanged draft doesn't rewrite state;
// undefined while a drawn image's file is still missing, so the next poll looks again.
let shownKey: string | undefined;
// The list last written, so a poll that finds the same tiles doesn't redraw the band.
let written: string | undefined;
let isChecking = false;
const sizes = new Map<string, Size | null>();
// Files whose first bytes aren't a PNG's: they never will be, so they aren't read again.
const notPng = new Set<string>();
// Source files sips couldn't convert, so a broken paste isn't retried on every poll.
const unconvertible = new Set<string>();

// Claude Code keeps its temp files in <base>/claude-<uid>, the base being
// CLAUDE_CODE_TMPDIR when set, else /tmp.
async function tempRoot($: EngineInterface): Promise<string> {
  const base = (await $.env.get("CLAUDE_CODE_TMPDIR")) ?? "/tmp";
  const uid = (await $.process.run(["id", "-u"])).stdout.trim();
  return `${base.replace(/\/+$/, "")}/claude-${uid}`;
}

// Each paste is cached as <tmp>/<project>/<session>/images/<n>.<ext>. The project
// folder is named after a working directory that may since have moved, so find it
// by the session id instead of rebuilding it.
async function imagesDir($: EngineInterface): Promise<string | undefined> {
  const sessionId = await $.session.id();
  if (found?.sessionId === sessionId) return found.dir;
  const root = await tempRoot($);
  const entries = await $.fs.list(root).catch(() => []);
  for (const entry of entries) {
    const dir = `${root}/${entry.name}/${sessionId}/images`;
    if (entry.kind === "dir" && (await $.fs.exists(dir))) {
      found = { sessionId, dir };
      return dir;
    }
  }
  return undefined;
}

// The terminal only decodes PNG from a file, so any other format is converted
// once with sips (macOS) to <session>/imageview-<n>.png.
async function pngFor($: EngineInterface, dir: string, n: number): Promise<string | undefined> {
  const png = `${dir}/${n}.png`;
  if (await $.fs.exists(png)) return png;
  const out = `${dir.replace(/\/images$/, "")}/imageview-${n}.png`;
  if (await $.fs.exists(out)) return out;
  const entries = await $.fs.list(dir).catch(() => []);
  const source = entries.find((entry) => entry.kind === "file" && entry.name.startsWith(`${n}.`));
  if (source === undefined) return undefined;
  const sourcePath = `${dir}/${source.name}`;
  if (unconvertible.has(sourcePath)) return undefined;
  const { exitCode } = await $.process
    .run(["sips", "-s", "format", "png", "-Z", "800", sourcePath, "--out", out])
    .catch(() => ({ exitCode: 1 }));
  if (exitCode === 0) return out;
  unconvertible.add(sourcePath);
  return undefined;
}

async function describe($: EngineInterface, dir: string | undefined, n: number): Promise<PastedImage> {
  const path = dir === undefined ? undefined : await pngFor($, dir, n);
  if (path === undefined || notPng.has(path)) return { n, path: null, size: null };
  if (!sizes.has(path)) {
    const base64 = await $.fs.read(path, { as: "bytes" }).then(
      (bytes) => bytes.base64,
      () => undefined, // too big to read: still drawable, just without its aspect ratio
    );
    const head = base64 === undefined ? undefined : pngSize(base64);
    if (head === null) {
      // A file no longer than the 24-byte header may still be being written; a longer one is settled.
      if (base64!.length > 32) notPng.add(path);
      return { n, path: null, size: null };
    }
    sizes.set(path, head ?? null);
  }
  return { n, path, size: sizes.get(path) ?? null };
}

async function check($: EngineInterface) {
  if (isChecking) return;
  isChecking = true;
  try {
    const numbers = imageNumbers((await $.prompt.read()).text);
    const key = numbers.join(",");
    if (key === shownKey) return;
    const dir = numbers.length > 0 ? await imagesDir($) : undefined;
    const list: PastedImage[] = [];
    for (const n of numbers) list.push(await describe($, dir, n));
    shownKey = list.every((image) => image.path !== null) ? key : undefined;
    const json = JSON.stringify(list);
    if (json === written) return;
    await update($, images, () => list);
    written = json;
  } finally {
    isChecking = false;
  }
}

export const register: Register = (on) => {
  on("session.start", async ($, e, next) => {
    $.clock.every(POLL_MS, () => check($));
    return next(e);
  });

  on("ui.render", { component: "AbovePrompt" }, async ($, e, next) => {
    if (e.surface !== "terminal" || e.props.hasSurvey) return next(e);
    const list = await read($, images);
    if (list.length === 0) return next(e);

    const { Box, Image, Text } = $.ui.resolve(e);
    const cells = fitRow(
      list.map((image) => image.size),
      e.props.maxRows,
      e.props.bodyColumns,
    );
    if (cells.length === 0) return next(e);
    const hidden = list.length - cells.length;
    const below = await next(e);

    return (
      <Box flexDirection="column">
        <Box flexDirection="row" columnGap={1}>
          {list.slice(0, cells.length).map((image, i) => {
            const { columns, rows } = cells[i] ?? { columns: 4, rows: 1 };
            return (
              <Box
                key={`tile-${image.n}`}
                flexDirection="column"
                alignItems="center"
                borderStyle="round"
                borderDimColor
              >
                {image.path === null ? (
                  <Box width={columns} height={rows} alignItems="center" justifyContent="center">
                    <Text dimColor wrap="truncate">
                      no preview
                    </Text>
                  </Box>
                ) : (
                  <Image
                    key={`image-${image.n}`}
                    source={{ file: image.path, format: "png" }}
                    columns={columns}
                    rows={rows}
                    alt={`[Image #${image.n}]`}
                  />
                )}
                <Text dimColor>#{image.n}</Text>
              </Box>
            );
          })}
          {hidden > 0 && <Text dimColor>+{hidden}</Text>}
        </Box>
        {below}
      </Box>
    );
  });
};
