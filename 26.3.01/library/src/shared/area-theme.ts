import {validColor} from './card-presentation';
export const themeFields=['themePrimary','themeBoard','themeColumn','themeCard','themeCardEdge','themeFilter','themeFilterActive','themeButton'] as const;
export type ThemeField=typeof themeFields[number];
export type ThemeSettings=Partial<Record<ThemeField,string>>;
export function themeColor(value:unknown):string|undefined{return validColor(value)?value.toLowerCase():undefined;}
function rgb(hex:string):number[]{return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));}
function luminance(hex:string):number{return rgb(hex).map(v=>{const c=v/255;return c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4);}).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);}
export function contrast(a:string,b:string):number{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
export function foreground(background:string):string{return contrast(background,'#ffffff')>=contrast(background,'#000000')?'#ffffff':'#000000';}
export function readableAccent(accent:string,background:string):string{
 if(contrast(accent,background)>=4.5)return accent;
 const a=rgb(accent),b=rgb(foreground(background));
 for(let i=1;i<=20;i++){const c='#'+a.map((v,j)=>Math.round(v+(b[j]-v)*i/20).toString(16).padStart(2,'0')).join('');if(contrast(c,background)>=4.5)return c;}
 return foreground(background);
}
/** Only validated hex colors are emitted. Missing/invalid settings inherit the native theme. */
export function themeVariables(p:ThemeSettings|undefined):Record<string,string>{
 const primary=themeColor(p?.themePrimary),board=themeColor(p?.themeBoard),column=themeColor(p?.themeColumn),card=themeColor(p?.themeCard),edge=themeColor(p?.themeCardEdge);
 const v:Record<string,string>={};
 if(primary){v['--yk-accent']=primary;v['--yk-primary-fg']=foreground(primary);v['--yk-link']=primary;}
 if(board){v['--yk-canvas']=board;v['--yk-canvas-fg']=foreground(board);}
 if(column){v['--yk-track']=column;v['--yk-track-fg']=foreground(column);}
 if(card){v['--yk-card-bg']=card;v['--yk-card-fg']=foreground(card);}
 if(board)v['--yk-canvas-link']=readableAccent(primary??'#0c66e4',board);
 if(card)v['--yk-card-link']=readableAccent(primary??'#0c66e4',card);
 if(edge)v['--yk-default-card-edge']=edge;
 const filter=themeColor(p?.themeFilter),active=themeColor(p?.themeFilterActive)??primary;
 if(filter){v['--yk-filter-bg']=filter;v['--yk-filter-fg']=foreground(filter);}
 if(active){v['--yk-filter-active-bg']=active;v['--yk-filter-active-fg']=foreground(active);}
 const button=themeColor(p?.themeButton)??primary;
 if(button){v['--yk-button-bg']=button;v['--yk-button-fg']=foreground(button);}
 return v;
}
