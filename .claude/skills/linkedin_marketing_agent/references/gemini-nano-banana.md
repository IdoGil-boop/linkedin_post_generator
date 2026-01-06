# Gemini “Nano Banana” image generation (Gemini API)

## Model mapping
- Nano Banana: `gemini-2.5-flash-image`
- Nano Banana Pro: `gemini-3-pro-image-preview`

## Capabilities
- Text-to-image and image editing with conversational prompts.
- All generated images include an invisible SynthID watermark.

## Implementation notes
- Treat Gemini API key as a workspace secret (encrypt at rest).
- Save: prompt, model, output image URL, generation metadata.
- Generate multiple variations per concept; show a gallery for marketer review.
- Add a “brand style” prompt wrapper (logo avoidance rules, typography rules, safe margins).

## Compliance
- Do not attempt to remove or obscure watermarks.

