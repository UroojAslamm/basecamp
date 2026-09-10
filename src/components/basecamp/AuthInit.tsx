"use client";
import { useEffect } from "react";
import { ensureAuth } from "@/lib/auth";
export default function AuthInit(){ useEffect(()=>{ ensureAuth(); },[]); return null; }
