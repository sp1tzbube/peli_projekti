# Ohjelmisto 2 Peliprojekti

## Tiimin jäsenet

**Dmytro Orlov, Dmitrii Stepanov, Leonid Prodanov, Tonny Wang**

# Moomin Runner – Tie kotiin

Selainpeli, jossa sankari juoksee kotiin laaksoon. Pelaaja hyppää esteiden yli,
kyykistyy lintujen alta ja tapaa matkalla ystäviä, jotka auttavat. Mitä pidemmälle
pääset, sitä enemmän pisteitä saat. Parhaat tulokset tallennetaan palvelimelle
ja näytetään tulostaulukossa.

## Toiminnallisuudet ja ominaisuudet

- Pelaajan nimen syöttäminen
- Pelin aloittaminen
- Hahmon automaattinen liikkuminen
- Esteiden yli hyppääminen
- Lintujen alta kyykistyminen
- Pisteiden kerääminen
- Tuloksen tallentaminen
- Parhaiden tulosten näyttäminen tulostaulukossa
- Pelin uudelleen aloittaminen
- Pelaajalla on kolme elämää
- Pelin nopeus kasvaa ajan myötä
- Tauko (P-näppäin)
- Peli toimii myös puhelimella (kosketuspainikkeet)

## Ohjaus

- Välilyönti tai ylänuoli: hyppy (pidä pohjassa, niin hyppy on korkeampi)
- Alanuoli: kyykisty
- Vasen ja oikea nuoli: liiku
- P tai Esc: tauko

## Esteet ja hahmot

Esteet tulevat peliin vähitellen:

- Kivet ja kanto: hyppää yli
- Sähköpylväät (100 pisteestä): hyppää yli
- Linnut (250 pisteestä): kyykisty alle
- Haisuli (300 pisteestä): ei vie elämää, mutta varastaa 10 % pisteistä. Jos hyppäät yli, saat +25 pistettä.
- Mörkö (700 pisteestä): vie elämän ja jäädyttää maan

Ystävät auttavat, kun juokset niiden läpi:

- Nuuskamuikkunen: peli hidastuu 5 sekunniksi
- Muumimamma: +1 elämä
- Nipsu: tuplapisteet 10 sekunnin ajan

Pelin lopussa näkyy kuva: iloinen, jos teit uuden ennätyksen, muuten surullinen.

## Käytetyt teknologiat

- JavaScript
- Flask ja Python 
- CSS
- HTML
- JSON
- Upstash Redis(database in vercel)

## Käynnistys

    pip install -r requirements.txt
    python app.py

Avaa selaimessa: http://127.0.0.1:5000

## Rajapinta (API)

Selain ja palvelin puhuvat JSON-muodossa.

- POST /api/score: tallentaa pelin tuloksen. Esimerkki: {"name": "Anna", "score": 1234}
- GET /api/leaderboard: 10 parasta pelaajaa. Jokainen nimi näkyy vain kerran.
- GET /api/player/<nimi>: pelaajan paras tulos ja pelien määrä

Nimen kirjainkoolla ei ole väliä: "Anna" ja "anna" ovat sama pelaaja.

## Tietojen tallennus

Peli ei käytä ulkoista rajapintaa. Kaikki tiedot kulkevat oman Flask-palvelimen kautta.

- Omalla koneella tulokset tallennetaan tiedostoon data/scores.json.
- Vercelissä tulokset tallennetaan Upstash Redis -tietokantaan.

## Projektin rakenne

    app.py              Flask-palvelin ja rajapinta
    requirements.txt    tarvittavat Python-kirjastot
    data/scores.json    tallennetut tulokset
    templates/
        index.html      sivun rakenne (aloitus, peli, peli ohi)
    static/
        css/style.css   tyylit
        img/            pelin kuvat
        js/main.js      näkymät, ohjaus ja tulostaulukko
        js/game.js      pelisilmukka, pisteet, elämät, ystävät
        js/player.js    sankarin liike, hyppy ja animaatio
        js/obstacles.js esteet, Haisuli ja Mörkö
        js/api.js       fetch-kutsut palvelimelle

## Työnjako

- Dmytro Orlov: palvelin (app.py, api.js, tallennus)
- Dmitrii Stepanov: käyttöliittymä (index.html, style.css, main.js)
- Leonid Prodanov: pelimaailma ja esteet (game.js, obstacles.js)
- Tonny Wang: sankari (player.js)

## Kuvat

- Pelin kuvat (sankari, esteet ja hahmot) on tehty ChatGPT:n avulla.