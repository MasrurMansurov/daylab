/**
 * Browser storage written under the product's old name moves to "daylab:". Runs inline in the
 * root layout before anything else reads storage, on every page, and does nothing once the old
 * keys are gone. The old prefix is spelled here, and only here, because this is what finds
 * people's data under it: the offline check-in queue, Year in Pixels, settings on this device.
 *
 * Both keys present (a tab still running the old code wrote after the move):
 * - the offline queue merges, the last action per habit and day winning (as enqueue() does);
 * - a Year in Pixels year merges, days missing from the new one taken from the old;
 * - anything else keeps the new value.
 * Remove after every device has been seen again (see the after-pilot list).
 */
export const OLD_STORAGE_PREFIX = "streakly:"
export const STORAGE_PREFIX = "daylab:"

export const STORAGE_RENAME_SCRIPT = `(function(w){try{var O=${JSON.stringify(OLD_STORAGE_PREFIX)},N=${JSON.stringify(STORAGE_PREFIX)};[w.localStorage,w.sessionStorage].forEach(function(s){if(!s)return;var keys=[];for(var i=0;i<s.length;i++){var k=s.key(i);if(k&&k.indexOf(O)===0)keys.push(k)}keys.forEach(function(k){var n=N+k.slice(O.length),old=s.getItem(k),cur=s.getItem(n);if(cur===null)s.setItem(n,old);else if(k.indexOf(O+"offline:")===0){try{var m=[];(JSON.parse(old)||[]).concat(JSON.parse(cur)||[]).forEach(function(t){m=m.filter(function(q){return!(q.habitId===t.habitId&&q.date===t.date)});m.push(t)});s.setItem(n,JSON.stringify(m))}catch(e){}}else if(k.indexOf(O+"pixels:")===0&&k.indexOf(O+"pixels:labels:")!==0){try{var a=JSON.parse(old)||{},b=JSON.parse(cur)||{};for(var d in a)if(!(d in b))b[d]=a[d];s.setItem(n,JSON.stringify(b))}catch(e){}}s.removeItem(k)})})}catch(e){}})(window)`
