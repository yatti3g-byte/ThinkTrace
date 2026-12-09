// StudyDesk 共通の効果音（Web Audio で音を作る。音のファイルも外部ライブラリも使わない）
//
// 使い方：Sfx.play("correct") / Sfx.setMuted(true) / Sfx.isMuted()
// 音の種類：tap・correct・wrong・pass・deal・tick・urgent・finish・fanfare
// 消音の設定は localStorage の "thinkTraceSfxMuted" に残す（全アプリ共通）。
(function (root) {
  "use strict";
  const KEY = "thinkTraceSfxMuted";
  let ctx = null;
  let muted = false;
  try { muted = (root.Store ? root.Store.readText(KEY) : root.localStorage.getItem(KEY)) === "1"; } catch (e) {}

  function audio() {
    if (muted) return null;
    const AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) { try { ctx = new AC(); } catch (e) { return null; } }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }
  // 1つの音：周波数（Hz）、長さ（秒）、波の形、音量、鳴らし始めるまでの時間（秒）
  function tone(freq, dur = 0.12, type = "triangle", vol = 0.12, delay = 0) {
    const a = audio(); if (!a) return;
    const t = a.currentTime + delay, osc = a.createOscillator(), gain = a.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain); gain.connect(a.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  const SOUNDS = {
    tap: () => tone(520, 0.07, "sine", 0.1),
    deal: () => tone(440, 0.09, "triangle", 0.1),
    pass: () => { tone(392, 0.08, "triangle", 0.1); tone(440, 0.1, "triangle", 0.1, 0.08); },
    correct: () => { tone(523.25, 0.1, "triangle", 0.12); tone(659.25, 0.1, "triangle", 0.12, 0.07); tone(1046.5, 0.18, "sine", 0.12, 0.14); },
    wrong: () => { tone(220, 0.18, "square", 0.06); tone(196, 0.22, "square", 0.06, 0.1); },
    tick: () => tone(660, 0.05, "square", 0.04),
    urgent: () => tone(880, 0.06, "square", 0.07),
    finish: () => { tone(523.25, 0.16, "triangle", 0.12); tone(659.25, 0.16, "triangle", 0.12, 0.12); tone(783.99, 0.3, "triangle", 0.12, 0.24); },
    fanfare: () => { tone(523.25, 0.14, "triangle", 0.13); tone(659.25, 0.14, "triangle", 0.13, 0.1); tone(783.99, 0.22, "triangle", 0.14, 0.2); tone(1046.5, 0.35, "sine", 0.14, 0.32); },
  };

  root.Sfx = {
    play(name) { try { (SOUNDS[name] || (() => {}))(); } catch (e) {} },
    setMuted(m) { muted = !!m; try { if (root.Store) root.Store.writeText(KEY, muted ? "1" : "0"); else root.localStorage.setItem(KEY, muted ? "1" : "0"); } catch (e) {} },
    isMuted: () => muted,
  };
})(window);
