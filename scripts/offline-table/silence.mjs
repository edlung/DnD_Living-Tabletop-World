/* global AudioDestinationNode, AudioNode, HTMLMediaElement -- runs in the page. */

// The edition checks turn the sound on to test its controls; nothing may reach the speakers.
function mute() {
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (to, ...rest) {
    return to instanceof AudioDestinationNode ? to : connect.call(this, to, ...rest);
  };
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    this.muted = true;
    return play.call(this);
  };
}

/** Every context this browser opens from now on is silent. */
export function silent(browser) {
  const open = browser.newContext.bind(browser);
  browser.newContext = async (options) => {
    const context = await open(options);
    await context.addInitScript(mute);
    return context;
  };
  return browser;
}
