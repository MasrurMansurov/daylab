/** Where the device remembers a folded sidebar (localStorage; per device, never synced). */
export const SIDEBAR_KEY = "daylab:sidebar"

/**
 * Runs before the shell is parsed (root layout): a folded sidebar is folded at the first paint,
 * so the page never jumps from wide to narrow. CSS reacts to html[data-sidebar] (globals.css).
 */
export const SIDEBAR_SCRIPT = `try{if(localStorage.getItem(${JSON.stringify(SIDEBAR_KEY)})==="collapsed")document.documentElement.dataset.sidebar="collapsed"}catch(e){}`
