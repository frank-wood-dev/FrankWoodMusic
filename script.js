// ==UserScript==
// @name         Frank Wood Distro Loop
// @namespace    http://tampermonkey.net/
// @version      1.2
// @description  Distro kid playlist
// @include      *://distrokid.com/*
// @grant        none
// ==/UserScript==

/*
NOTE
  Must start chrome with:

  "C:\Program Files\Google\Chrome\Application\chrome.exe" --disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows

  So that throttling (and other things) is off.
*/

/* songs
"Another Day In Paradise (single)" | value/id: "102954108"
"Cool Beans (single)" | value/id: "98040266"
"Embrace the Retro (single)" | value/id: "98040539"
"Groovy (single)" | value/id: "98681008"
"I'm Gone, So Long (single)" | value/id: "48579013"
"Jazz Man (single)" | value/id: "98636448"
"Mortality (single)" | value/id: "71491497"
"Our Word is Our Bond (single)" | value/id: "72528967"
"Rolling Down The Hill (single)" | value/id: "49859951"
"So Sad to End This Way (single)" | value/id: "98680768"
"Turmoil (single)" | value/id: "97514500"
"When the Lights Come On (single)" | value/id: "97515567"
*/

(function () {
  const targetPage = 'https://distrokid.com/wheel/';
  const spinPage = 'https://distrokid.com/wheel/spin/';

  const minute = 60000;
  const song = '102954108';
  const buttons = ['Spin Wheel', 'Spin Again!', 'Spin once more!'];

  let logSeq = 0;

  function wait(ms, msg) {
    if (msg) {
      log(msg);
    }

    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

  function logSongOptions() {
    const select = document.getElementById('wheelSongId');

    if (!select) {
      log('   ...song dropdown not found...');

      return;
    }

    log('   ...available songs...');

    for (let i = 0; i < select.options.length; i++) {
      const option = select.options[i];

      log(
        '      song: "' + option.text + '" | value/id: "' + option.value + '"',
      );
    }
  }

  function getTimeStamp() {
    const d = new Date();

    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const yyyy = d.getFullYear();

    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    const ss = String(d.getSeconds()).padStart(2, '0');
    const ms = String(d.getMilliseconds()).padStart(3, '0');

    return (
      mm + '/' + dd + '/' + yyyy + ' ' + hh + ':' + min + ':' + ss + ':' + ms
    );
  }

  function log(msg) {
    logSeq++;

    console.log('[DistroLoop-' + logSeq + ']: ' + getTimeStamp(), msg);
  }

  function selectSong(song) {
    //logSongOptions();

    log('   ...selecting song...');

    const dropDown = document.getElementById('wheelSongId');

    if (!dropDown) {
      log('   ...song dropdown not found.');

      return false;
    }

    dropDown.value = song;
    dropDown.dispatchEvent(new Event('change', { bubbles: true }));

    return true;
  }

  function getWaitTime() {
    const min = 1;
    const max = 30;

    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  async function connectToSpotify(ms) {
    log('   ...Connecting to Spotify...');

    const connectButton = document.querySelector(
      '[onclick="connectWithSpotifyWheel();"]',
    );

    if (!connectButton) {
      log('   ...Connect button not found');

      return false;
    }

    connectButton.click();

    const start = Date.now();

    while (Date.now() - start < ms) {
      if (window.location.href === spinPage) {
        return true;
      }

      await wait(500);
    }

    return false;
  }

  function isAlreadyPlayed() {
    const text = document.body.innerText || '';

    if (text.includes('already played')) {
      return true;
    }

    if (text.includes('Only once per 24 hours')) {
      return true;
    }

    return false;
  }

  async function waitForSpinButton(buttonText, ms, spinNum) {
    const timeout = ms;
    const start = Date.now();

    let getElements = true;
    let stuckCount = 0;

    while (Date.now() - start < timeout) {
      const btn = document.getElementById('btn-spin-wheel');

      if (btn) {
        const value = (btn.value || '').trim();
        const text = (btn.innerText || btn.textContent || '').trim();

        if (spinNum === 2 && btn.disabled && value === 'Spin Wheel') {
          stuckCount++;

          log(
            '   ...possible stuck state (' +
              stuckCount +
              ') while waiting for spin #2...',
          );

          if (stuckCount >= 20) {
            log('   ...confirmed stuck state for spin #2...');

            return false;
          }
        } else {
          stuckCount = 0;
        }

        const style = window.getComputedStyle(btn);
        const isVisible =
          style.display !== 'none' &&
          style.visibility !== 'hidden' &&
          btn.offsetParent !== null;

        if (
          !btn.disabled &&
          isVisible &&
          (value.toLowerCase() === buttonText.toLowerCase() ||
            text.toLowerCase() === buttonText.toLowerCase())
        ) {
          return btn;
        } else {
          log(
            '   ...button state mismatch for spin #' +
              spinNum +
              ': value="' +
              value +
              '" text="' +
              text +
              '" disabled="' +
              btn.disabled +
              '" visible="' +
              isVisible +
              '"...',
          );

          if (spinNum === 2 && getElements) {
            await cycleElements();

            getElements = false;
          }
        }
      }

      await wait(1000);
    }

    return false;
  }

  async function cycleElements() {
    log('   ...cycling elements (filtered)...');

    const allElements = document.querySelectorAll('*');

    for (let i = 0; i < allElements.length; i++) {
      const el = allElements[i];
      const text = (el.innerText || el.textContent || '').trim();
      const value = (el.value || '').trim();
      const disabled = !!el.disabled;
      const cursor = window.getComputedStyle(el).cursor;

      if (
        text ||
        value ||
        disabled ||
        cursor === 'pointer' ||
        el.id ||
        el.tagName === 'INPUT' ||
        el.tagName === 'BUTTON'
      ) {
        console.log('-----------------------------');
        console.log('TAG:', el.tagName);
        console.log('ID:', el.id || '');
        console.log('CLASS:', el.className || '');
        console.log('TEXT:', text.substring(0, 120));
        console.log('VALUE:', value);
        console.log('DISABLED:', disabled);
        console.log('CURSOR:', cursor);
        console.log('OUTER:', (el.outerHTML || '').substring(0, 300));
      }
    }

    log('   ...cycling elements done.');
  }

  async function run() {
    await wait(5000, 'Starting in 5 seconds...');

    const current = window.location.href;

    log('   ...current page: ' + current);

    //at the start of this loop, we must be on the target page.
    if (current !== targetPage && current !== spinPage) {
      //houston, we have a problem -- we must be on one of these two pages
      log('   ...Not on target or spin page; terminating program/script.');

      return;
    }

    if (current === targetPage) {
      if (!selectSong(song)) {
        log('   ...song could NOT be selected; terminating.');

        return;
      }

      //We know now we are on the target page
      log('   ...song selected successfully.');

      //connect to spotify
      if (!(await connectToSpotify(10000))) {
        log('   ...could NOT connect to Spotify; terminating.');

        return;
      }
    } else {
      const existingSpinButton = document.getElementById('btn-spin-wheel');

      if (existingSpinButton && existingSpinButton.disabled) {
        log(
          '   ...spin page is not ready; spin button is disabled; going back to target page...',
        );

        window.location.href = targetPage;

        return;
      }

      if (isAlreadyPlayed()) {
        const time = getWaitTime();

        log('   ...already played today -- wait for  ' + time + ' minutes...');

        await wait(time * minute);

        window.location.href = targetPage;

        return;
      }

      let spinFail = false;
      let spinNum = 0;

      //spin here
      for (const buttonText of buttons) {
        spinNum++;

        log(
          '   ...spin #' +
            spinNum +
            '; finding button (wait for up to 60 seconds)... "' +
            buttonText +
            '"...',
        );

        const btn = await waitForSpinButton(buttonText, 60000, spinNum);

        if (!btn) {
          spinFail = true;

          break;
        }

        log('   ...button found; clicking button....');

        btn.click();

        if (spinNum === 1) {
          log('   ...button clicked; waiting 15 seconds after spin #1...');

          await wait(15000);
        } else if (spinNum < buttons.length) {
          log('   ...button clicked; waiting 10 seconds...');

          await wait(10000);
        }
      }

      let msg = '   ...entire loop complete';

      if (spinFail) {
        log('   ...there was a spin failure on spin #' + spinNum + '!');
        log('   ...waiting 10 seconds before retrying from target page...');

        await wait(10000);

        window.location.replace(targetPage);

        return;
      }

      const time = getWaitTime();

      log(msg + '; wait for ' + time + ' minutes...');

      await wait(time * minute);

      window.location.href = targetPage;
    }
  }

  run().catch(function (error) {
    console.log.error('Script failed:', error);
  });
})();
