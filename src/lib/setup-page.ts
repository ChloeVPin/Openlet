const escape = (text: string) =>
  text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

/** What a copy of Openlet shows until it is set up. It depends on nothing. */
export function setupPage(problems: string[]) {
  return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>Openlet isn’t set up yet</title>
<style>
  body { margin: 0; min-height: 100dvh; display: grid; place-items: center; background: #f5f5f5; color: #1a1a1a; font: 16px/1.5 system-ui, sans-serif }
  main { width: min(32rem, 100% - 3rem) }
  h1 { font-size: 24px; line-height: 1.25; margin: 0 0 16px }
  ul { margin: 0 0 16px; padding: 0; list-style: none; display: grid; gap: 8px }
  li { background: #fff; border-radius: 12px; padding: 12px 16px }
  p { margin: 0; color: #595959 }
  a { color: #3546e6 }
</style>
<main>
  <h1>Openlet isn’t set up yet</h1>
  <ul>${problems.map((problem) => `<li>${escape(problem)}</li>`).join('')}</ul>
  <p>Put the settings in <b>.env</b> and start Openlet again. <a href="https://github.com/ChloeVPin/Openlet/blob/HEAD/docs/setup.md">How to set it up</a></p>
</main>
`
}
