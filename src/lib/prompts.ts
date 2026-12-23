const PROMPTS = [
  "Ano ang isang bagay na ayaw mong makalimutan ngayong linggo?",
  "Sino ang nagpatawa sa iyo ngayong araw?",
  "Anong amoy, tunog o lasa ang magpapaalala sa iyo ng Grade 12?",
  "Ano ang pinakamahirap na nagawa mo kamakailan?",
  "Kung may theme song ang araw mo, ano iyon?",
  "Sino ang gusto mong pasalamatan, at bakit?",
  "Saan kayo laging tumatambay ng mga kaibigan mo?",
  "Ano ang natutunan mo na wala sa libro?",
  "Anong payo ang ibibigay mo sa Grade 11 na ikaw?",
  "Ano ang baon o merienda mo ngayon? Sino ang kasama mo?",
  "Ano ang ikinakakaba mo tungkol sa susunod na taon?",
  "Ano ang ipinagmamalaki mo ngayon, kahit maliit lang?",
  "Aling subject ang mami-miss mo? Alin ang hindi?",
  "Ano ang inside joke ninyo na kayo lang ang nakakaintindi?",
  "Ilarawan ang classroom ninyo sa isang taong hindi pa ito nakikita.",
  "Kailan mo huling naramdaman na kaya mo pala?",
  "Aling guro ang hindi mo makakalimutan, at bakit?",
  "Ano ang ginagawa mo pag-uwi mo galing school?",
  "Kung mauulit mo ang isang araw ngayong taon, alin iyon?",
  "Ano ang pangarap mo ngayon? Iba na ba ito sa dati?",
  "Ano ang huling napagkuwentuhan ninyo ng pamilya mo?",
  "Anong kanta ang paulit-ulit mong pinapakinggan ngayon?",
  "Ano ang gusto mong baguhin bukas?",
  "Sino ang gusto mong mas makilala bago mag-graduation?",
  "Ano ang nagpagaan ng araw mo?",
  "Ano ang itinatago mong remembrance mula sa school?",
  "Paano ka nagpapahinga kapag pagod ka na?",
  "Ano ang sasabihin mo sa sarili mo limang taon mula ngayon?",
];

/** The same prompt for everyone all day, then a new one after midnight. */
export function promptFor(date: string) {
  const day = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000);
  return PROMPTS[day % PROMPTS.length];
}
