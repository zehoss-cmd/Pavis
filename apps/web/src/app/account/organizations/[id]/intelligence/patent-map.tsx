'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import coordinates from '@/lib/patents/country-coordinates.json';

import {countryName,geographyCount as count,registeredJurisdiction,type GeographyRow} from '@/lib/patents/geography-explorer';
import {GeographyExplorer} from './geography-explorer';

export type {GeographyRow} from '@/lib/patents/geography-explorer';
const locations=coordinates as Record<string,number[]>;
export function PatentMap({organizationId,familyId,countries,initialCountry='',enableMap=true}:{
 organizationId:string;familyId:string;countries:GeographyRow[];initialCountry?:string;enableMap?:boolean;
}){
 const mapNode=useRef<HTMLDivElement>(null),mapRef=useRef<maplibregl.Map|null>(null);
 const [selected,setSelected]=useState(()=>registeredJurisdiction(initialCountry,countries)),[mapError,setMapError]=useState(false);
 const selectCountry=useCallback((code:string)=>{
  setSelected(code);
  const url=new URL(window.location.href);
  if(code)url.searchParams.set('country',code);else url.searchParams.delete('country');
  window.history.replaceState(null,'',url.pathname+url.search+url.hash);
  const point=locations[code];
  if(point&&mapRef.current)mapRef.current.flyTo({center:[point[0],point[1]],zoom:2.8,essential:false});
 },[]);
 useEffect(()=>{
  if(!mapNode.current) return;
  let map:maplibregl.Map;
  let active=true;
  try {
   maplibregl.setWorkerUrl('/maplibre/maplibre-gl-worker.mjs');
   map=new maplibregl.Map({container:mapNode.current,style:'https://tiles.openfreemap.org/styles/liberty',center:[15,25],zoom:1.3});
   mapRef.current=map;
   map.on('load',()=>{
    const initial=registeredJurisdiction(new URLSearchParams(window.location.search).get('country'),countries);
    const requested=initial?locations[initial]:undefined;
    const points=countries.map(row=>locations[row.jurisdiction]).filter((point):point is number[]=>!!point);
    if(requested) map.jumpTo({center:[requested[0],requested[1]],zoom:2.8});
    else if(points.length===1) map.jumpTo({center:[points[0][0],points[0][1]],zoom:2.5});
    else if(points.length>1) {const bounds=new maplibregl.LngLatBounds();for(const point of points) bounds.extend([point[0],point[1]]);map.fitBounds(bounds,{padding:45,maxZoom:2.5,duration:0});}
    if(mapNode.current) mapNode.current.dataset.mapReady='true';
   });
   map.addControl(new maplibregl.NavigationControl({showCompass:false}),'top-right');
   map.on('error',()=>setMapError(true));
   for(const row of countries) {
    const point=locations[row.jurisdiction]; if(!point) continue;
    const button=document.createElement('button'); button.type='button'; button.className='patent-map-marker';
    button.textContent=count(row.total); button.setAttribute('aria-label',`${countryName(row.jurisdiction)} ${count(row.total)}건`);
    button.addEventListener('click',()=>selectCountry(row.jurisdiction));
    new maplibregl.Marker({element:button}).setLngLat([point[0],point[1]]).addTo(map);
   }
  } catch {queueMicrotask(()=>{if(active) setMapError(true);});return ()=>{active=false;};}
  return ()=>{active=false;mapRef.current=null;map.remove();};
 },[countries,selectCountry]);
 return <div className="patent-map-layout">
  {enableMap&&<section className="panel patent-map-panel" aria-label="특허 국가 지도">
   <div className="patent-map-canvas" ref={mapNode} aria-label="국가별 특허가 표시된 지도"/>
   {mapError&&<p role="status" className="map-warning">일부 지도 데이터를 불러오지 못했습니다. 아래 국가 목록을 이용해 주세요.</p>}
   <p className="map-attribution"><a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noreferrer">© OpenMapTiles</a> · Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a></p>
  </section>}
  <GeographyExplorer organizationId={organizationId} familyId={familyId} countries={countries} selected={selected} onSelect={selectCountry} onReset={()=>selectCountry('')}/>
 </div>;
}
