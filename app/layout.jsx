import 'katex/dist/katex.min.css'
import './global.css'
export const metadata={title:'知芽 · 家庭学习空间',description:'每天一点，慢慢成长。',icons:{icon:'/leaf.svg',apple:'/icon-192.png'},manifest:'/manifest.webmanifest'}
export const viewport={width:'device-width',initialScale:1,themeColor:'#f9f6ef'}
export default function Layout({children}){return <html lang="zh-CN"><body>{children}</body></html>}
