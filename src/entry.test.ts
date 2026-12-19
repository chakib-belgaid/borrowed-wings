import { expect, test } from "bun:test";
test("document loads the client entry into the game host", async () => {
  const html = await Bun.file(new URL("../index.html", import.meta.url)).text();
  expect(html).toContain("<title>Borrowed Wings</title>");
  expect(html).toContain('id="game"');
  expect(html).toContain('src="/src/main.ts"');
});
