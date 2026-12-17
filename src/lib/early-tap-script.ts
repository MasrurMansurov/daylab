/**
 * Inline in the root layout, before anything else runs: remembers a tap on an
 * element with `data-early-tap="<key>"` until its component mounts and replays
 * it (useEarlyTap in src/components/early-tap.tsx). Lives outside the "use
 * client" file so the server layout gets the string, not a client reference.
 *
 * A remembered tap is kept from React (stopImmediatePropagation; this listener
 * is registered first, on document, in the capture phase). Otherwise a tap in
 * the moment between hydration and useEarlyTap's effect would run twice, once
 * by React and once replayed, and a check-in would undo itself. So until the
 * key is ready, the replay is the only way the tap counts.
 */
export const EARLY_TAP_SCRIPT = `(function(){var w=window,q=w.__earlyTaps=[];w.__earlyTapReady={};document.addEventListener("click",function(e){var t=e.target,el=t&&t.closest&&t.closest("[data-early-tap]");if(!el)return;var k=el.getAttribute("data-early-tap");if(w.__earlyTapReady[k])return;e.preventDefault();e.stopImmediatePropagation();if(q.indexOf(k)<0)q.push(k);el.setAttribute("data-early-tapped","")},true)})()`
