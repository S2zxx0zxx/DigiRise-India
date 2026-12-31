"use client";
import {useEffect,useState} from "react";
import {BOOKING_URL,isCanonicalSupportHost,isNextoSupportPath} from "@/lib/narrow-public-support.mjs";
export default function NarrowBookingLink({className=""}:{className?:string}){
 const [visible,setVisible]=useState(false);
 useEffect(()=>{setVisible(isCanonicalSupportHost(window.location)&&isNextoSupportPath(window.location.pathname))},[]);
 if(!visible)return null;
 return <div className="dr-narrow-booking"><a className={className} href={BOOKING_URL} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Book a complimentary 30-minute consultation <span aria-hidden="true">↗</span></a><p>Availability shown by Calendly. Opening it does not reserve a meeting.</p></div>;
}
