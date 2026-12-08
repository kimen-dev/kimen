---
'@kimen/tokens': patch
---

`kimen-tokens build-theme` warns when a theme seeded from onmars sets only some tones of a colour ramp, such as 1 of the 11 `brand` tones, and asks for the complete ramp. Its contrast failures, and those of `check-theme --contrast`, now give the colours of both tokens, the ratio and the minimum, and a value that would pass. The build also names the public token each colour comes from. The theme guide asks for complete ramps.
