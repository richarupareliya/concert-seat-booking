export const shows = [
  ['Afterglow Live','Midnight Frequencies','Electronic','2027-06-12T14:00:00Z','Mumbai','Harbour Dome',1500,'A panoramic electronic set of analog synths, deep bass and a ring of light above the harbour.'],
  ['The Ember Lines','Afterglow','Rock','2027-01-30T13:30:00Z','Bengaluru','Copper Yard',1200,'Distorted guitars meet soaring choruses as the four-piece bring their new album to the open air.'],
  ['Mira Vale','Velvet Skies','Pop','2027-02-14T14:00:00Z','Mumbai','Harbour Dome',1800,'A neon pop spectacle with live dancers, glittering synths and a stripped-back piano encore.'],
  ['Arun Blue','Blue Hour','Jazz','2027-03-06T14:30:00Z','Delhi','Riverside Hall',900,'A saxophone quartet plays late-night standards and original compositions in an intimate hall.'],
  ['Kairo West','City Static','Hip-hop','2027-03-27T13:30:00Z','Pune','Foundry Arena',1400,'Rapid-fire verses and bass-heavy beats meet a live percussion crew in a converted factory.'],
  ['Tara Sen','Wildflower Sessions','Folk','2027-04-17T12:30:00Z','Jaipur','Amber Gardens',750,'An outdoor evening of folk stories, fingerpicked guitar and close vocal harmonies at sunset.'],
  ['Phase Atlas','Electric Tides','Dance','2027-05-22T14:00:00Z','Goa','Palms Amphitheatre',2000,'A coastal dance set built around soaring house melodies, live mixing and sweeping blue lasers.'],
].map(([artist,name,genre,startsAt,city,venue,base,description],i) =>
  ({id:i+1,artist,name,genre,startsAt,city,venue,base,description}))

export function describe(concert) {
  const info = shows.find(s => s.id === concert.id)
  return { ...info, ...concert }
}

