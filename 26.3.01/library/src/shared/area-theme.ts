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

export type ColorMode='light'|'dark';
/** Legacy automatic appearance falls back to light while the host shell is not theme-aware. */
export function colorMode(v:unknown):ColorMode{return v==='dark'?'dark':'light';}
export const darkTheme:Record<string,string>={'--yk-surface':'#252b34','--yk-canvas':'#1c2129','--yk-muted':'#2e3642','--yk-track':'#222933','--yk-soft':'#343d49','--yk-card-bg':'#303844','--yk-card-fg':'#e0e5ed','--yk-border':'#414b59','--yk-canvas-fg':'#e0e5ed','--yk-track-fg':'#e0e5ed','--yk-text':'#e0e5ed','--yk-accent':'#a5a5e0','--yk-link':'#b0c1ef','--yk-canvas-link':'#b0c1ef','--yk-card-link':'#b0c1ef','--yk-primary-fg':'#20232d','--yk-filter-bg':'#303844','--yk-filter-fg':'#e0e5ed','--yk-filter-active-bg':'#a5a5e0','--yk-filter-active-fg':'#20232d','--yk-button-bg':'#a5a5e0','--yk-button-fg':'#20232d','--yk-danger':'#f1a2a3','--primary-fg-color':'#e0e5ed','--primary-bg-color':'#252b34','--secondary-bg-color':'#2e3642','--color-border':'#414b59','--color-primary':'#a5a5e0','--color-danger':'#f1a2a3'};
export const lightTheme:Record<string,string>={'--yk-surface':'#ffffff','--yk-canvas':'#ffffff','--yk-muted':'#f3f4f6','--yk-track':'#eaedf1','--yk-soft':'#f0f2f4','--yk-card-bg':'#ffffff','--yk-card-fg':'#273241','--yk-border':'#d8dde4','--yk-canvas-fg':'#273241','--yk-track-fg':'#273241','--yk-accent':'#3266a8','--yk-link':'#3266a8','--yk-primary-fg':'#ffffff','--primary-fg-color':'#273241','--primary-bg-color':'#ffffff','--secondary-bg-color':'#f3f4f6','--color-border':'#d8dde4','--color-primary':'#3266a8'};

/** Component-only palette. Keep configured action colors in dark mode, but use dark surfaces. */
export function appearanceTheme(p:ThemeSettings|undefined,mode:ColorMode):Record<string,string>{
 const dark=mode==='dark',v={...(dark?darkTheme:lightTheme),...(!dark?themeVariables(p):{})};
 const primary=themeColor(p?.themePrimary),canvas=v['--yk-canvas'],card=v['--yk-card-bg'];
 const accent=primary??v['--yk-accent'];
 v['--yk-accent']=readableAccent(accent,canvas);
 v['--yk-link']=v['--yk-canvas-link']=readableAccent(accent,canvas);
 v['--yk-card-link']=readableAccent(accent,card);
 v['--yk-role-parent']=readableAccent(dark?'#a1bbdb':'#466f9e',card);v['--yk-role-task']=readableAccent(dark?'#b0bfd0':'#687a91',card);
 const active=themeColor(p?.themeFilterActive)??primary??(dark?'#44546f':'#3266a8');
 v['--yk-filter-active-bg']=active;v['--yk-filter-active-fg']=foreground(active);
 const hover=themeColor(p?.themeFilter)??v['--yk-soft'];
 v['--yk-filter-hover-bg']=hover;v['--yk-filter-hover-fg']=readableAccent(accent,hover);
 const button=themeColor(p?.themeButton)??primary??(dark?darkTheme['--yk-button-bg']:lightTheme['--yk-accent']);
 v['--yk-button-bg']=button;v['--yk-button-fg']=foreground(button);
 v['--yk-primary-fg']=foreground(v['--yk-accent']);
 return v;
}
