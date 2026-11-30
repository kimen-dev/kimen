# Using ki-toc

Point `for` at a region in the same document or shadow root. The default `levels` are 2–3. Supply stable heading IDs for shareable links. The active link follows scrolling, and selecting a link moves focus to the heading. Place authored links in the default slot to provide navigation before registration.

```html
<ki-toc for="deploy-guide">
  <nav aria-label="On this page">
    <a href="#prepare-release">Prepare</a>
    <a href="#verify-release">Verify</a>
  </nav>
</ki-toc>
<article id="deploy-guide" tabindex="0" style="block-size:10rem;overflow:auto" aria-label="Release guide">
  <h2 id="prepare-release">Prepare</h2>
  <p>Review the checks and select the release.</p>
  <h3 id="verify-environment">Check the environment</h3>
  <p>Confirm the services and the active configuration.</p>
  <h2 id="verify-release">Verify</h2>
  <p>Check that the deployment reports healthy.</p>
</article>
```
