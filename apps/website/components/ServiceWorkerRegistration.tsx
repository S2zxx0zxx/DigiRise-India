"use client";
import {useEffect} from "react";
export default function ServiceWorkerRegistration(){useEffect(()=>{if(process.env.NODE_ENV==="production"&&window.isSecureContext&&"serviceWorker" in navigator){void navigator.serviceWorker.register("/sw.js").catch(()=>{/* Offline support is optional; do not disrupt the page. */});}},[]);return null;}
