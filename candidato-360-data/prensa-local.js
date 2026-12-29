/* Prensa de departamentos cuyos municipios se llaman como otra cosa.
   «Armenia» es un país, «Calarcá» el alias de un disidente, «Córdoba» otro
   departamento. Para esos municipios la consulta lleva el departamento y los
   medios de la zona, y un titular solo cuenta si no cae en `trampas`.
   Lo leen candidato-360-panel.js (navegador) y briefing/motor.py (Python): lo
   que va después del «=» tiene que ser JSON puro.
     sitios     medios locales que se consultan uno por uno (site:)
     medios     nombres con que Google News firma a los medios de la zona
     trampas    palabras que delatan al otro (sin tildes, en mayúscula)
     estrictos  municipios donde además se exige medio local o el departamento */
window.C360PrensaLocal = {
  "QUINDIO": {
    "nombre": "Quindío",
    "sitios": ["cronicadelquindio.com", "elquindiano.com"],
    "medios": ["CRONICA DEL QUINDIO", "EL QUINDIANO", "LA CUYABRA", "CIUDADREGION", "TELECAFE", "EL PEREIRANO", "ALCALDIA DE", "GOBERNACION DEL QUINDIO"],
    "senas": ["QUINDI", "CUYABR", "EJE CAFETERO", "CORDILLER"],
    "trampas": {
      "ARMENIA": ["AZERBAIY", "EREVAN", "YEREVAN", "KARABAJ", "PASHINIAN", "PASHINYAN", "CAUCASO", "TURQUIA", "GEORGIA", "MOSCU", "KREMLIN", "UEFA", "NATIONS LEAGUE", "REPUBLICA DE ARMENIA", "ANTIOQUIA", "MANTEQUILLA"],
      "BUENAVISTA": ["CENTRO COMERCIAL", "MALL", "BARRANQUILLA", "SANTA MARTA", "MONTERIA", "SUCRE", "BOYACA", "BARRIO BUENAVISTA", "VILLAVICENCIO", "GUAJIRA"],
      "CALARCA": ["ALIAS", "DISIDEN", "FARC", "GUERRILL", "ESTADO MAYOR", "MORDISCO", "NEGOCIACION", "CESE AL FUEGO", "ORDENES DE CAPTURA", "FISCAL GENERAL", "CATATUMBO", "CAQUETA", "GUAVIARE"],
      "CIRCASIA": ["RUSIA", "CAUCASO"],
      "CORDOBA": ["MONTERIA", "ARGENTINA", "ESPANA", "ANDALUC", "GOBERNACION DE CORDOBA", "GOBERNADOR DE CORDOBA", "SINU", "TIERRALTA", "LORICA", "SAHAGUN", "CERETE", "AYAPEL", "MEZQUITA", "TALLERES", "BELGRANO", "NARINO", "SUCRE"],
      "GENOVA": ["ITALI", "SAMPDORIA", "SERIE A", "FLOTILLA", "GENOA", "LIGURIA", "PUERTO DE GENOVA"],
      "MONTENEGRO": ["PODGORICA", "SERBIA", "BALCAN", "UEFA", "OTAN", "UNION EUROPEA", "ELIMINATORI", "PLAZA MONTENEGRO"],
      "PIJAO": ["TOLIMA", "ORTEGA", "COYAIMA", "NATAGAIMA", "INDIGENA", "CONSTRUCTORA", "PIJAOS"],
      "QUIMBAYA": ["TESORO QUIMBAYA", "TESORO DE LOS QUIMBAYA", "MUSEO DE AMERICA", "CULTURA QUIMBAYA", "PEREIRA", "MADRID"],
      "SALENTO": ["ITALIA", "LECCE", "APULIA", "PUGLIA"]
    },
    "estrictos": ["ARMENIA", "BUENAVISTA", "CORDOBA", "GENOVA", "MONTENEGRO"]
  }
};
