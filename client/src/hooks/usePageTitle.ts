import { useEffect } from 'react'

// Each page sets its own browser-tab title. document.title lives outside React,
// so updating it is a side effect, which is what useEffect is for.
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} | MyGameFolio`
  }, [title])
}
