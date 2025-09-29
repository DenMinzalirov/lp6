/**
 * Bundled by jsDelivr using Rollup v2.79.1 and Terser v5.19.2.
 * Original file: /npm/version-compare@3.11.0/edition-browsers/index.js
 *
 * Do NOT use SRI with dynamically generated files! More information: https://www.jsdelivr.com/using-sri-with-dynamic-files
 */
var r;function e(e,n){const a=String(e).split("."),t=String(n).split(".");for(let e=0;e<Math.min(a.length,t.length);e++){const n=Number(a[e]),s=Number(t[e]);if(n>s)return r.GreaterThan;if(s>n)return r.LessThan;if(!isNaN(n)&&isNaN(s))return r.GreaterThan;if(isNaN(n)&&!isNaN(s))return r.LessThan}return r.EqualTo}!function(r){r[r.LessThan=-1]="LessThan",r[r.EqualTo=0]="EqualTo",r[r.GreaterThan=1]="GreaterThan"}(r||(r={}));export{r as VersionIs,e as default};
