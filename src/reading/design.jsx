import React from 'react';
const symbols = {
  book: <><path d="M12 6C9 4 5 3.5 2 4.5v14c3-1 7-.6 10 1.5 3-2.1 7-2.5 10-1.5v-14c-3-1-7-.5-10 1.5ZM12 6v14"/></>,
  shelf: <path d="M3 3v18M7 3v18m4-16v16m3-17 6 16M2 20h20"/>,
  headphones: <path d="M3 15v-3a9 9 0 0 1 18 0v3M6 12h1v9H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2ZM18 12h-1v9h2a2 2 0 0 0 2-2v-5a2 2 0 0 0-2-2Z"/>,
  play:<path fill="currentColor" d="m6 4 13 8-13 8z"/>,
  pause:<path d="M8 5v14m8-14v14" strokeWidth="4"/>,
  sun:<><circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></>,
  moon:<path d="M20 15.5A9 9 0 0 1 8.5 4 9 9 0 1 0 20 15.5Z"/>,
  close:<path d="m5 5 14 14m0-14L5 19"/>,
  clock:<><circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/></>,
  sound:<path d="M2 10h4l6-5v14l-6-5H2zM16 8q4 4 0 8m3-11q6 7 0 14"/>,
  mute:<path d="M2 10h4l6-5v14l-6-5H2zM16 9l6 6m0-6-6 6"/>,
  door:<path d="M2 21h20M5 20V4h14v16M6 4l8 3v14m-3-8v1"/>,
  menu:<path d="M2 6h20M2 12h20M2 18h20"/>,
  lock:<><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 4v3"/><rect x="4" y="10" width="16" height="11" rx="2"/></>,
};
export function Icon({name,size=20}){
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{symbols[name]}</svg>;
}
export function Lamp(){
  return <svg className="lamp" viewBox="0 0 44 54" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    <path d="M18 11C10-1 34-1 26 11m-9 0h10l6 7H11zm-3 7-4 20 4 6h16l4-6-4-20M12 48h20l-2-4H14zm1-27h18M11 38h22M18 21l-2 17m10-17 2 17M17 14h10"/>
    <path d="M22 24c-.1 4-4 6-3.5 9 1 5 7.5 4 7-1 0-2-2.7-5-3.5-8" fill="currentColor" stroke="none"/>
    <path d="M4 19l3 2M2 29h4m-3 9 3-2m34-17-3 2m5 8h-4m3 9-3-2" opacity=".8"/>
  </svg>;
}
export function Ornament(){return <div className="ornament" aria-hidden="true"><i/><b/><i/></div>}
