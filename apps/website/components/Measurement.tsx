"use client";
import {useEffect,useRef} from "react";
import {validContainer} from "@/lib/measurement.mjs";
import {startMeasurement} from "@/lib/measurement-runtime.mjs";
const container=process.env.NEXT_PUBLIC_DR_GTM_ID;
export default function Measurement(){
  const ref=useRef<HTMLElement>(null);
  useEffect(()=>startMeasurement(ref.current,container),[]);
  return validContainer(container)?<aside ref={ref} aria-label="Analytics preferences"/>:null;
}
