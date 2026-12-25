export const INDIAN_STATES = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh',
  'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi NCR', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep',
  'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry',
  'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
]

const simplify = (name: string) => name.toLowerCase().replace(/&/g, 'and').replace(/[^a-z]/g, '')

/** Older or shorter names used by the postal service */
const OTHER_NAMES: Record<string, string> = {
  andamanandnicobar: 'Andaman and Nicobar Islands',
  chattisgarh: 'Chhattisgarh',
  dadraandnagarhaveli: 'Dadra and Nagar Haveli and Daman and Diu',
  damananddiu: 'Dadra and Nagar Haveli and Daman and Diu',
  delhi: 'Delhi NCR',
  newdelhi: 'Delhi NCR',
  orissa: 'Odisha',
  pondicherry: 'Puducherry',
  uttaranchal: 'Uttarakhand',
}

/** The state in our list for a name from the postal service, or '' when unknown. Never a guess: parcels go there. */
export function matchIndianState(name?: string | null, district?: string | null): string {
  if (/^(leh|kargil)/i.test(district ?? '')) return 'Ladakh' // Still filed under Jammu & Kashmir
  const key = simplify(name ?? '')
  return OTHER_NAMES[key] ?? INDIAN_STATES.find((state) => simplify(state) === key) ?? ''
}
