export function Mark() {
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden>
      <rect width="40" height="40" rx="13" fill="#16755e" />
      <circle cx="13" cy="12" r="4.2" fill="#ffd57e" />
      <path d="M8 29V21H16V16H23V10H31V29Z" fill="#edfff3" />
      <path d="M15 29L31 17V29Z" fill="#93d6ad" />
    </svg>
  )
}
export function CourseIcon({ n }: { n: number }) {
  return (
    <svg viewBox="0 0 44 44" width="42" height="42" aria-hidden>
      <rect width="44" height="44" rx="12" fill={['#def3e9', '#e9eefa', '#ffeddc'][n % 3]} />
      {n % 3 === 0 ? (
        <g strokeWidth="1.9">
          <circle cx="17" cy="22" r="10" fill="#88d5b6" fillOpacity=".5" stroke="#218363" />
          <circle cx="27" cy="22" r="10" fill="#f6c77f" fillOpacity=".55" stroke="#de8b33" />
        </g>
      ) : (
        <g fill="none" strokeLinecap="round">
          <path d="M9 28H35 M19 9V36" stroke={n % 3 === 1 ? '#8299c9' : '#d0a278'} strokeWidth="1.4" />
          <path
            d={n % 3 === 1 ? 'M10 13 Q21 50 34 11' : 'M9 34 Q24 35 32 10'}
            stroke={n % 3 === 1 ? '#4d75cd' : '#db8238'}
            strokeWidth="2.3"
          />
          {n % 3 === 2 && (
            <>
              <path d="M14 34L36 12" stroke="#be692f" strokeWidth="1.8" />
              <circle cx="25" cy="23" r="3" fill="#be692f" />
            </>
          )}
        </g>
      )}
    </svg>
  )
}
