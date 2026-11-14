import { aborted } from "./capture-session.js";
const release = stream => stream?.getTracks().forEach(track => { track.onended = null; track.stop(); });
const alive = stream => stream?.getVideoTracks().some(track => track.readyState === "live");

/** Own the camera, optional microphone and unresolved permissions for one mounted workspace. */
export function cameraSource(devices = navigator.mediaDevices) {
  let camera = null, mic = null, facing = "", pending = null, pendingFacing = "", generation = 0, disposed = false;
  return {
    get video() { return camera; },
    async ensure(nextFacing, audio = false) {
      const token = ++generation;
      if (disposed) throw aborted();
      if (!devices?.getUserMedia) throw Object.assign(new Error("Camera unavailable"), { name: "NotSupportedError" });
      if (!audio) { release(mic); mic = null; }
      if (facing !== nextFacing || !alive(camera)) {
        if (!pending || pendingFacing !== nextFacing) {
          release(camera); camera = null; pendingFacing = nextFacing;
          const request = devices.getUserMedia({ video: { facingMode: nextFacing, width: { ideal: 1600 } }, audio: false });
          pending = request;
          request.then(stream => {
            if (disposed || pending !== request) { release(stream); return; }
            camera = stream; facing = nextFacing;
          }, () => {}).finally(() => { if (pending === request) pending = null; });
        }
        await pending;
      }
      if (disposed || token !== generation || !alive(camera)) throw aborted();
      if (audio && !mic?.getAudioTracks().some(track => track.readyState === "live")) {
        const requested = await devices.getUserMedia({ video: false, audio: true });
        if (disposed || token !== generation) { release(requested); throw aborted(); }
        if (!requested.getAudioTracks().length) { release(requested); throw Object.assign(new Error("Microphone unavailable"), { name: "NotFoundError" }); }
        mic = requested;
      }
      return audio ? new MediaStream([...camera.getVideoTracks(), ...mic.getAudioTracks()]) : camera;
    },
    dispose() { disposed = true; generation++; pending = null; release(camera); release(mic); camera = mic = null; }
  };
}
