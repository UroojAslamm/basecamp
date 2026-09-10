"use client";
export const AUTH_KEY="basecamp:auth";
export function isAuthed(){ return typeof window!=="undefined" && localStorage.getItem(AUTH_KEY)==="1"; }
export function mockLogin(){ if(typeof window!=="undefined") localStorage.setItem(AUTH_KEY,"1"); }
export function logout(){ if(typeof window!=="undefined") localStorage.removeItem(AUTH_KEY); }
export function ensureAuth(){ if(typeof window!=="undefined" && !localStorage.getItem(AUTH_KEY)) localStorage.setItem(AUTH_KEY,"1"); } // hardcoded Julian per AGENTS.md §8
