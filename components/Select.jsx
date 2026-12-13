import {ChevronDown} from 'lucide-react'

export default function Select({className='', ...props}){
  return <span className={'select-box '+className}>
    <select {...props}/>
    <ChevronDown size={20} aria-hidden="true"/>
  </span>
}
