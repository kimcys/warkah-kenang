// Marketing presentation only. Never changes event settings, schemas or demo data.
export const CELEBRATION_STYLES = [
  { id: "malay", label: "Melayu", demo: "suit-dress", events: [["solemnisation", "Akad nikah"], ["reception", "Resepsi"], ["engagement", "Pertunangan"]] },
  { id: "chinese", label: "Cina", demo: "chinese", events: [["tea", "Upacara minum teh"], ["banquet", "Jamuan perkahwinan"]] },
  { id: "indian", label: "India", demo: "indian", events: [["engagement", "Pertunangan"], ["ceremony", "Upacara perkahwinan"], ["reception", "Resepsi"]] }
];
// Session-only, retaining each selection through language rerenders.
export const celebrationStyleState = { culture: "malay", events: {} };
export function celebrationStyle(state = celebrationStyleState) {
  const culture = CELEBRATION_STYLES.find(c => c.id === state.culture) || CELEBRATION_STYLES[0];
  const event = culture.events.find(([id]) => id === state.events?.[culture.id]) || culture.events[0];
  return { culture, event, festive: ["reception", "banquet"].includes(event[0]) };
}
