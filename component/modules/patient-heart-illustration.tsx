export function PatientHeartIllustration() {
  return <svg viewBox="0 0 240 290" role="img" aria-label="Illustration of a human heart" className="mx-auto h-full max-h-[310px] w-full">
    <defs>
      <linearGradient id="heart-muscle" x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#f8c2cd" /><stop offset=".36" stopColor="#e87590" /><stop offset=".73" stopColor="#bd3c67" /><stop offset="1" stopColor="#81345e" />
      </linearGradient>
      <linearGradient id="heart-vessel" x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#f7c6d0" /><stop offset=".48" stopColor="#e46b83" /><stop offset="1" stopColor="#b82f55" />
      </linearGradient>
      <linearGradient id="heart-vein" x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#bbb8dd" /><stop offset="1" stopColor="#776396" />
      </linearGradient>
      <radialGradient id="heart-light" cx=".25" cy=".2" r=".8">
        <stop stopColor="#ffe4e6" stopOpacity=".7" /><stop offset="1" stopColor="#ffe4e6" stopOpacity="0" />
      </radialGradient>
    </defs>
    <path d="M135 102C130 74 140 55 157 40L170 15 186 23 176 50C163 70 161 84 166 105Z" fill="url(#heart-vessel)" />
    <path d="M158 43L150 16 160 11 171 36M172 36L184 12 194 18 182 44" fill="url(#heart-vessel)" />
    <path d="M88 98L77 48 94 41 108 89Z" fill="url(#heart-vein)" />
    <path d="M66 114C49 109 42 101 40 90L48 79 70 92 88 104Z" fill="url(#heart-vessel)" />
    <path d="M154 96C170 76 187 72 203 76L207 91C190 94 179 106 169 119Z" fill="url(#heart-vein)" />
    <path d="M105 99C80 86 53 99 48 126 39 160 63 185 78 213 91 239 111 264 130 276 151 261 179 233 192 207 205 182 204 154 187 130 173 109 151 94 132 96Z" fill="url(#heart-muscle)" />
    <path d="M105 99C80 86 53 99 48 126 39 160 63 185 78 213 91 239 111 264 130 276 151 261 179 233 192 207 205 182 204 154 187 130 173 109 151 94 132 96Z" fill="url(#heart-light)" />
    <path d="M95 115C87 104 82 94 88 84 93 75 105 74 115 80 126 87 133 98 133 111L115 132Z" fill="url(#heart-vessel)" />
    <path d="M119 113C126 94 141 79 161 73L172 83C154 93 145 108 140 126Z" fill="url(#heart-vein)" />
    <path d="M60 120C70 107 84 110 95 121 104 133 106 146 102 159 79 159 63 148 60 120Z" fill="url(#heart-vessel)" />
    <g fill="none" strokeLinecap="round">
      <path d="M119 127C125 148 135 160 137 181S130 227 129 253" stroke="#a53358" strokeWidth="3" />
      <path d="M134 171C148 167 161 156 168 143M137 185C153 185 165 179 178 165M132 210C117 200 105 189 94 173" stroke="#a53358" strokeWidth="2" />
      <path d="M78 130C70 153 80 181 93 198M145 131C157 146 161 159 160 173" stroke="#f6a6b7" strokeWidth="2.5" />
    </g>
  </svg>;
}
