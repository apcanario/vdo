// A stand-in, not the encoder. grv makes its MP3 with @breezystack/lamejs, which is under the LGPL; the suite does not carry it. The engine of
// grv names that package in a worker, and the build asks for the name, so it finds this. The worker is never started: src/mirrors/grv/take.ts
// stands in its place and keeps the sound as it is, a WAV file.
export class Mp3Encoder { constructor() { throw new Error('The suite has no MP3 encoder'); } }
