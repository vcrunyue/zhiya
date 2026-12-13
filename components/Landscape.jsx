const P=({d,c,...p})=><path d={d} fill={c} {...p}/>
function Tree({x,y,s,c}){
 return <g transform={`translate(${x} ${y}) scale(${s})`}><P d="M0 0C-40 5 -48 -24 -39 -64Q-23 -142 4 -132C31 -128 55 -43 40 -15Q33 0 0 0" c={c}/><path d="M0 18V-93M0 -23l23 -23M0 -46l-20 -16M0 -64l15 -15" stroke="#374c3e" opacity=".45" strokeWidth="3" fill="none" strokeLinecap="round"/></g>
}
export function Bear(){
 return <g strokeLinecap="round" strokeLinejoin="round">
 <ellipse cy="2" rx="147" ry="18" fill="#385b48" opacity=".24"/>
 <g stroke="#7e4e32" strokeWidth="3.5">
 <P d="M-86 -48Q-100 -111 -49 -142L51 -144Q98 -122 84 -28L55 -5H-60Z" c="#d89352"/>
 {[-1,1].map(i=><g key={i} transform={'scale('+i+' 1)'}><circle cx="79" cy="-213" r="39" fill="#de9953"/><circle cx="78" cy="-211" r="23" fill="#a76232" stroke="none"/></g>)}
 <P d="M-102 -177C-97 -225 -58 -250 2 -249C67 -249 99 -211 104 -166Q129 -86 4 -91Q-121 -86 -102 -177" c="#edb26d"/></g>
 <P d="M0 -235q-1 -33 -29 -33q1 27 29 33M0 -235q3 -41 42 -39q-1 37 -42 39" c="#5d894a" stroke="#436642" strokeWidth="2.5"/>
 <ellipse cy="-144" rx="38" ry="30" fill="#ffe4be"/>
 <P d="M-12 -158Q0 -164 12 -158Q13 -148 0 -145Q-13 -149 -12 -158" c="#483123"/>
 <path d="M0 -146v6m0 0q-9 10 -16 0m16 0q7 10 15 0" stroke="#513523" strokeWidth="3" fill="none"/>
 {[-1,1].map(i=><g key={i} transform={'scale('+i+' 1)'}><ellipse cx="49" cy="-164" rx="6" ry="8" fill="#493326"/><ellipse cx="70" cy="-144" rx="14" ry="7" fill="#e67f52" opacity=".75"/><path d="M43 -188q8 -5 14 -1" stroke="#9b6133" strokeWidth="4" fill="none"/></g>)}
 <P d="M-97 -120Q-44 -131 0 -108Q39 -132 96 -118L82 -34L0 -8L-83 -33Z" c="#fff4d4" stroke="#865b3d" strokeWidth="3"/>
 <P d="M-103 -111Q-49 -115 -1 -95Q42 -116 102 -111L90 -24Q41 -25 0 -4Q-40 -23 -91 -24Z" c="#407563" stroke="#244d45" strokeWidth="4"/>
 <path d="M0 -92V-10" stroke="#90ab7a" strokeWidth="4"/>
 <P d="M44 -53q-20 -6 -18 -20q18 0 18 20m1 -1q0 -22 20 -23q1 17 -20 23" c="#ffdc83"/>
 {[-1,1].map(i=><g key={i} transform={'scale('+i+' 1)'} stroke="#805237" strokeWidth="3"><ellipse cx="96" cy="-75" rx="22" ry="29" fill="#eaae65" transform="rotate(32 96 -75)"/><ellipse cx="83" cy="-25" rx="34" ry="36" fill="#e7a35b"/><ellipse cx="84" cy="-22" rx="18" ry="15" fill="#ab673a" stroke="none"/>{[70,84,98].map(x=><circle key={x} cx={x} cy={x===84?-46:-42} r="5" fill="#ab673a" stroke="none"/>)}</g>)}
 </g>
}
export default function Landscape({tall=false}){
 return <svg aria-hidden="true" className="scene" viewBox={tall?'0 -250 800 920':'0 40 800 530'} preserveAspectRatio={tall?'xMidYMax slice':'xMidYMax meet'}>
 <defs><linearGradient id="sky" x2="0" y2="1"><stop stopColor="#ffe5ba"/><stop offset="1" stopColor="#fff3d9"/></linearGradient><filter id="grain"><feTurbulence baseFrequency=".62" numOctaves="3" stitchTiles="stitch"/></filter></defs>
 {tall&&<path fill="url(#sky)" d="M-500 -1100H1400V400H-500Z"/>}
 <circle cx="594" cy={tall?15:180} r={tall?82:77} fill="#ffbf65"/>
 <g fill="#fffaf0" opacity=".92" className="breeze">{[[211,145],[689,109],[108,202],[490,221],[310,-69],[643,-147]].map(([x,y],i)=><path key={i} transform={`translate(${x} ${y}) scale(${i%2?1:.72})`} d="M-77 0q2 -19 33 -17q10 -52 56 -31q13 5 17 21q28 -14 42 14q20 -1 21 13Z"/>)}</g>
 <g stroke="#6f6652" strokeWidth="4" strokeLinecap="round" fill="none"><path d="M306 118q13 -1 19 10q3 -13 18 -15m11 -26q10 1 14 8q6 -9 14 -8m-110 79q7 -2 12 5q3 -9 11 -10"/></g>
 <P c="#efc593" d="M-200 380Q0 270 120 313T452 260T800 172L1100 270V500H-200Z"/>
 <P c="#abc6a1" d="M-200 200Q-33 193 199 319T607 294T1100 289V500H-200Z"/>
 <P c="#759e74" d="M-220 299Q-120 219 69 298T420 358Q632 332 923 202L1100 479H-220Z"/>
 <P c="#9fc8b7" d="M-220 375H1060V478H-220Z"/>
 <path stroke="#eef1c4" strokeWidth="4" strokeLinecap="round" d="M151 399h74m48 10h78m175 -20h140m-470 -6h90m146 35h58"/>
 <Tree x={55} y={378} s={1.75} c="#537c58"/><Tree x={133} y={380} s={.89} c="#89a855"/><Tree x={746} y={385} s={1.7} c="#4a7657"/><Tree x={671} y={396} s={1} c="#9eb65e"/>
 <P c="#c1d17d" d="M-300 344Q139 385 353 426Q587 455 1100 294V890H-300Z"/>
 <P c="#a6bf67" d="M-300 379Q180 382 551 465L1070 494V850H-300Z"/>
 <P c="#f3d691" d="M118 439Q496 442 575 524L280 760H665Q780 490 352 445Z"/>
 <g transform={tall?'translate(406 502) scale(1.14)':'translate(456 505) scale(1.36)'}><Bear/></g>
 <P c="#648e52" d="M-260 445Q-90 346 35 470Q36 409 92 469Q156 400 200 497Q270 471 318 570H-260ZM890 433Q771 376 771 447Q710 423 663 503Q570 470 528 570H890Z"/>
 {[[168,415],[120,470],[62,442],[237,482],[185,523],[290,518],[647,465],[579,511],[724,490],[384,542],[687,385],[213,397],[53,531],[705,531]].map(([x,y],i)=><g key={i} transform={`translate(${x} ${y}) scale(${.46+i%4*.22})`}><path stroke="#53784e" strokeWidth="2.5" d="M0 0q5 15 0 29M2 20l-10 -9" fill="none"/>{[0,72,144,216,288].map(a=><ellipse key={a} transform={'rotate('+a+')'} cy="-7" rx="4.5" ry="7" fill="#fffcea"/>)}<circle r="4.5" fill="#f2aa3b"/></g>)}
 <path filter="url(#grain)" opacity=".105" d="M-200 -400H1000V800H-200Z"/>
 </svg>
}
