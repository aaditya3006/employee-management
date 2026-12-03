/* ==========================================================================
   RAILSAATHI - IN-APP BACK BUTTON (history navigation)
   js/core/history-nav.js

   Problem: the whole app is one page, so the phone/browser Back key left the
   app (e.g. straight to the Google search page) after opening Night
   Patrolling, a quick-action card, History, Settings, etc.

   Fix: every screen change made through showSection() / showSettingsPage()
   is recorded as a browser-history entry (same URL, nothing visible changes).
   Back / Forward then move between the app's own screens:
       Dashboard -> Night Patrolling form -> Preview
       Back      -> form             (the page the user was on earlier)
       Back      -> Dashboard
       Back      -> leaves the app (normal behaviour from the dashboard)

   Must load AFTER all section scripts (it wraps their functions).
   ========================================================================== */
(function (win, doc) {
  'use strict';

  var KEY = 'rsNav';
  var HOME = 'home-section';
  var restoring = false;
  var leaving = false;
  var activeCat = null;                       // module shown inside #form-section

  var origShowSection = win.showSection;
  var origHandleMenuSelect = win.handleMenuSelect;
  var origShowSettingsPage = win.showSettingsPage;

  if (typeof origShowSection !== 'function' || !win.history || !history.pushState) return;

  function loggedIn() { return Boolean(win.currentUserAuth); }

  function currentEntry() {
    var s = history.state;
    return s && s[KEY] ? s : null;
  }

  function makeState(section, cat) {
    var s = { section: section, cat: cat || null };
    s[KEY] = 1;
    return s;
  }

  /* Record the screen that was just shown. */
  function record(section) {
    if (restoring || !loggedIn()) return;
    try {
      var cur = currentEntry();
      var cat = section === 'form-section' ? activeCat : null;

      if (!cur) {
        // First app screen: make sure the dashboard is the base entry of the app.
        if (section === HOME) {
          history.replaceState(makeState(HOME), '', win.location.href);
        } else {
          history.replaceState(makeState(HOME), '', win.location.href);
          history.pushState(makeState(section, cat), '', win.location.href);
        }
      } else if (cur.section === section) {
        history.replaceState(makeState(section, cat), '', win.location.href);   // same screen, no new entry
      } else {
        history.pushState(makeState(section, cat), '', win.location.href);
      }
    } catch (error) {
      console.warn('History record skipped:', error);
    }
  }

  /* ---- wrap the functions that change screens ---- */
  win.showSection = function (id) {
    var result = origShowSection.apply(this, arguments);
    record(id);
    return result;
  };

  if (typeof origHandleMenuSelect === 'function') {
    win.handleMenuSelect = function (cat) {
      var result = origHandleMenuSelect.apply(this, arguments);
      if (cat && cat !== 'approve' && cat !== 'attendance' && cat !== 'attendance-coming-soon') {
        activeCat = cat;
        var cur = currentEntry();
        if (!restoring && loggedIn() && cur && cur.section === 'form-section') {
          try { history.replaceState(makeState('form-section', cat), '', win.location.href); } catch (e) { /* ignore */ }
        }
      }
      return result;
    };
  }

  if (typeof origShowSettingsPage === 'function') {
    win.showSettingsPage = function () {
      var result = origShowSettingsPage.apply(this, arguments);
      record('settings-section');
      return result;
    };
  }

  /* ---- Back / Forward: show the screen stored in the history entry ---- */
  function restore(state) {
    restoring = true;
    try {
      var section = state.section;
      if (section === 'form-section' && state.cat && typeof origHandleMenuSelect === 'function') {
        // Same module already on screen: just show it again (keeps what the user typed,
        // exactly like the in-app "Edit Form" button). Different module: open that module.
        if (activeCat !== state.cat || state.cat === 'tajournal') {
          origHandleMenuSelect(state.cat);
          activeCat = state.cat;
        } else {
          origShowSection('form-section');
        }
      } else {
        origShowSection(section || HOME);
      }
    } catch (error) {
      console.warn('History restore failed, opening dashboard:', error);
      try { origShowSection(HOME); } catch (e) { /* ignore */ }
    } finally {
      restoring = false;
    }
  }

  win.addEventListener('popstate', function (event) {
    if (!loggedIn()) return;                       // pre-login landing has its own handler
    var state = event.state;

    if (state && state[KEY]) {
      leaving = false;
      restore(state);
      return;
    }

    // Went back past the dashboard onto a pre-login entry (e.g. "#login").
    // Keep going back once so the user actually leaves instead of seeing "nothing happen".
    if (!leaving) {
      leaving = true;
      history.back();
    }
  });
})(window, document);
