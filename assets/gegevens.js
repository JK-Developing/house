// Hier pas je de foto's en de video aan.
window.SITE = {
  // Map met de foto's. Nu de openbare foto's van de makelaar.
  // Eigen kopieën gebruiken? Zet ze in de map 'fotos' als 1.jpg, 2.jpg, ... en maak hiervan:
  //   foto: n => `fotos/${n}.jpg`,
  foto: n => `https://www.era.nl/blobs/era/w1200h800/69607/2026/49/maarssen-ab-degenplein-4-foto-${n}.jpg`,
  plattegrond: n => `https://www.era.nl/blobs/era/37529/2026/49/maarssen-ab-degenplein-4-plattegrond-${n}.jpg`,

  // Staat de video op YouTube? Vul dan hier de code in (het deel na 'v=' in de link).
  // Leeg laten betekent: de video in assets/video wordt afgespeeld.
  youtube: '',

  // Volgorde, groep en omschrijving van de foto's
  fotos: [
    [3,'buiten','Voorgevel met zitplek op het zuidwesten'],[1,'buiten','Voorzijde vanaf het pad'],[5,'buiten','Voordeur en bank'],
    [10,'beneden','Woonkamer met zicht op de tuin'],[11,'beneden','Zithoek'],[12,'beneden','Eethoek, keuken en wandnis'],[18,'beneden','Van de keuken naar de tuin'],
    [13,'beneden','Eethoek bij de keuken'],[14,'beneden','Open keuken'],[15,'beneden','Combimagnetron en 5-pits gaskookplaat'],[9,'beneden','Hal'],[20,'beneden','Hal en toilet'],[21,'beneden','Trap naar de eerste verdieping'],
    [23,'boven','Slaapkamer 2, achterzijde'],[24,'boven','Slaapkamer 2 met inbouwkast'],[25,'boven','Slaapkamer 1, voorzijde'],[27,'boven','Slaapkamer 3, nu werkkamer'],
    [28,'boven','Badkamer'],[29,'boven','Inloopdouche en dubbele wastafel'],[30,'boven','Toilet en wastafel in de badkamer'],[36,'boven','Vaste trap naar de tweede verdieping'],
    [37,'boven','Overloop met dakkapel en wasmachine'],[41,'boven','Slaapkamer 4, achterzijde'],[43,'boven','Slaapkamer 5 met dakraam'],[45,'boven','Slaapkamer 5'],
    [2,'buiten','Achtertuin van bovenaf'],[47,'buiten','Terras en tuin'],[46,'buiten','Terras met eettafel'],[48,'buiten','Achterzijde met dakkapel'],[49,'buiten','Voorzijde en pad'],
    [52,'buurt','Het huis vanaf de overkant van het water'],[50,'buurt','Het pad voor het huis'],[51,'buurt','Water en riet voor de deur'],[53,'buurt','Parkeren aan de achterzijde'],[54,'buurt','Speelveld in de buurt'],[55,'buurt','De Vecht']
  ],
  plattegronden: [[201,'Begane grond'],[202,'Eerste verdieping'],[203,'Tweede verdieping'],[205,'Berging'],[206,'Begane grond met tuin']],

  // Ruimtes in het 3D-model: laag, labelpunt [x,h,d], maat, tekst, foto's, kijkpunt [van, naar]
  ruimtes: {
    woonkamer:{n:'Woonkamer',l:'bg',p:[2.3,.3,6.2],m:'5,17 m breed, 2,50 m hoog',t:'Groot raam en loopdeur naar de tuin. Pvc-vloer met vloerverwarming, een wandnis en een trapkast.',f:[10,11,12],k:[[3.0,1.6,3.4],[1.9,1.15,7.6]]},
    keuken:{n:'Keuken',l:'bg',p:[4.1,.3,1.5],m:'2,81 × 3,03 m',t:'Open keuken met koel-vriescombinatie, 5-pits gaskookplaat met wokbrander, combimagnetron (2021) en vaatwasser. Screen voor het raam.',f:[14,13,15],k:[[4.45,1.6,3.05],[3.35,1.15,.4]]},
    hal:{n:'Hal en toilet',l:'bg',p:[1.6,.3,1.3],m:'2,26 × 2,93 m samen',t:'Meterkast, toilet met fonteintje en de trap naar boven. De cv-ketel en ventilatie zitten in een kast bij het toilet.',f:[9,20,21],k:[[1.6,1.6,.25],[1.35,1.25,3]]},
    slaap1:{n:'Slaapkamer 1',l:'v1',p:[3.4,3,1.9],m:'2,79 × 3,58 m',t:'Aan de voorzijde, met elektrisch rolluik en hor.',f:[25],k:[[2.95,4.35,2.7],[4.6,3.7,.2]]},
    slaap2:{n:'Slaapkamer 2',l:'v1',p:[3.0,3,5.5],m:'3,15 × 4,11 m',t:'De grootste slaapkamer, aan de tuinkant. Inbouwkast over de hele breedte met schuifdeuren.',f:[23,24],k:[[2.35,4.4,4.6],[4.4,3.5,7.6]]},
    slaap3:{n:'Slaapkamer 3',l:'v1',p:[.95,3,6.5],m:'1,92 × 3,06 m',t:'Aan de tuinkant, nu in gebruik als werkkamer.',f:[27],k:[[.8,4.4,5.6],[1.25,3.7,8.3]]},
    bad:{n:'Badkamer',l:'v1',p:[1.4,3,.7],m:'2,48 × 1,71 m',t:'Inloopdouche met regendouche, dubbele wastafel, tweede toilet en vloerverwarming.',f:[28,29,30],k:[[1.35,4.4,1.5],[1.9,3.5,.1]]},
    overloop:{n:'Overloop',l:'v2',p:[1.35,5.8,4.6],m:'1,90 × 6,01 m',t:'Ruim genoeg voor een bureau. Hier zitten ook de wasmachineaansluiting en de omvormer van de zonnepanelen.',f:[37,36],k:[[1.35,7.1,2.9],[1.0,6.4,7.6]]},
    slaap4:{n:'Slaapkamer 4',l:'v2',p:[3.4,5.8,6.2],m:'3,17 × 2,95 m',t:'Aan de tuinkant. Door de dakkapel is het plafond hier 2,75 m hoog.',f:[41],k:[[2.4,7.1,5.0],[4.4,6.3,7.4]]},
    slaap5:{n:'Slaapkamer 5',l:'v2',p:[3.4,5.8,2.8],m:'3,17 × 2,96 m',t:'Aan de voorzijde, met Velux-dakraam, hor en verduisterend screen. Bergruimte achter de knieschotten.',f:[43,45],k:[[2.35,7.0,3.4],[4.4,6.35,1.7]]},
    achtertuin:{n:'Achtertuin',l:'tuin',p:[2.0,.2,13.6],m:'13,94 × 5,77 m',t:'Terras, gras en borders met verlichting in de randen. Buitenkraan en achterom.',f:[2,47,48],k:[[3.8,1.65,19.8],[2.4,1.7,9]]},
    berging:{n:'Berging',l:'tuin',p:[1,2.7,20.5],m:'2,08 × 4,07 m',t:'Vrijstaand en van steen, met elektra en een sedumdak.',f:[2,47],k:[[4.6,1.7,17.2],[1.4,1.1,20.6]]},
    voortuin:{n:'Voortuin',l:'huis',p:[1.4,.4,-2.2],m:'5,35 × 2,81 m',t:'Op het zuidwesten, met middag- en avondzon. Het water ligt aan de overkant van het pad.',f:[5,3,50],k:[[.2,1.65,-5.6],[2.8,1.6,0]]}
  }
};
