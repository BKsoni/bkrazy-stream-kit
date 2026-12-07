# Your illustrated avatar: how to make and install it

Right now the scenes use a built-in **backlit silhouette** placeholder: your hair, glasses and beard, lit with the theme colours. It's a vector drawing, not a likeness of your face.

To get the real avatar, generate it in an image tool that accepts reference photos (Midjourney with `--cref`, ChatGPT/DALL·E with your photos attached, Leonardo Character Reference, Ideogram, etc.). Attach 2–3 of your photos, ideally the close selfie plus one front-facing mirror shot.

## Prompt (paste and attach your photos)

> Premium stylised gaming illustration of the man in the reference photos, waist-up portrait, facing camera with a confident, relaxed expression. Keep his exact features: voluminous dark swept-back wavy hair, thick dark rectangular glasses with a faint blue-violet lens tint, well-groomed full beard with moustache, warm brown skin, slim build. Wearing a dark indigo denim jacket over a black tee. Polished cel-shaded comic-book finish with clean ink lines and soft gradients, realistic proportions, not childish or chibi. Strong cinematic rim light: warm yellow from the left, hot pink/magenta from the right. Plain flat background for easy cutout. Vertical composition, centred, shoulders fully in frame.

For the **Tactical** theme, swap the rim-light line for: *"cool white rim light from the left, red rim light from the right, slightly grittier tactical look"*.

## Install it

1. Remove the background (remove.bg, Photoshop, or Canva) and export a **transparent PNG**, about **1600 px tall**, cropped at the waist.
2. Save it as `assets/avatar/avatar.png`. Every scene picks it up automatically.
3. Want a different avatar per theme? Save it as e.g. `assets/avatar/tactical.png` and add `&avatar=assets/avatar/tactical.png` to that scene's URL.

Animate it: AI image-to-video tools (Runway, Kling, Pika, Veo) can turn the still into a subtle "breathing/idle" loop. Export it as a WebM **with alpha**. Most tools export MP4, which has no transparency, so the simpler route is to let the kit animate the PNG (it already breathes and glows).
