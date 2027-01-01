Google MediaPipe Tasks Vision 0.10.21 (npm `@mediapipe/tasks-vision`) and its BlazeFace short-range model, Apache-2.0, unmodified.
`selfie_multiclass.f16.bin` is Google's `selfie_multiclass_256x256` (Apache-2.0) with its weights rounded to half floats; `core/clothes.js` turns it back into the normal file and uses it to find clothes, hands and head.
Used by `core/face.js` to find the eyes for the face-focus moods. Everything runs on the streaming PC.
Do not update to 1.x without checking: newer versions send usage metrics to Google (their README, "Privacy Notice"). This one makes no network calls.
