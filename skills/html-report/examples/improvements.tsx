import { Callout, Check, Checks, Compare, Details, Figure, Figures, formatBytes, formatDecimal, formatNumber, Intro, Lead, Report, Section } from 'html-report';

const seconds = (ms) => `${formatDecimal(ms / 1000)} s`;
const minutes = (ms) => `${formatNumber(Math.round(ms / 60_000))} min`;

const waiting = [
    { label: 'Zoeken in 40.000 producten', before: 1840, after: 210, note: 'Index op naam en merk, mediaan van 30 keer' },
    { label: 'Winkelwagen openen', before: 620, after: 180, note: 'Prijzen in één query in plaats van één per regel' },
    { label: 'Bestelling plaatsen', before: 2400, after: 1300, note: 'De bevestigingsmail gaat nu via de wachtrij' },
    { label: 'Startpagina, eerste beeld', before: 1100, after: 1040, noise: 80, note: 'De meetruis is 80 ms' }
];

const background = [
    { label: 'Nachtelijke voorraadimport', before: 1_260_000, after: 185_000, format: minutes },
    { label: 'Query’s per zoekopdracht', before: 87, after: 4 },
    { label: 'JavaScript op de productpagina', before: 912 * 1024, after: 388 * 1024, format: formatBytes },
    { label: 'Geheugen van de webserver', before: 412 * 1024 ** 2, after: 468 * 1024 ** 2, format: formatBytes, note: 'De index staat in het geheugen' },
    { label: 'Treffers uit de cache', before: 41, after: 93, format: (value) => `${value}%`, better: 'higher' },
    { label: 'Fouten per dag', before: 12, after: 12 }
];

export default (
    <Report
        title="De webshop is sneller, van zoeken tot afrekenen"
        kind="Meetrapport"
        model="Claude Opus 5.6"
        lang="nl"
        meta="27 december 2026 · release 5.2 tegen 5.1"
        brand={{ name: 'Fietsenhoek', color: '#c2410c', icon: 'bike' }}
    >
        <Lead>
            <p>Zoeken duurt nog 0,2 seconde, waar dat 1,8 was. Afrekenen gaat bijna twee keer zo snel. De webserver gebruikt daarvoor 56 MB meer geheugen.</p>
        </Lead>
        <Figures>
            <Figure value="10" label="metingen" />
            <Figure value="7" label="beter" />
            <Figure value="1" label="slechter" />
            <Figure value="2" label="gelijk of binnen de ruis" />
        </Figures>

        <Section title="Wat de klant merkt">
            <Intro>Tijd van klik tot beeld. De balken delen één schaal, dus een langere balk is altijd langer wachten.</Intro>
            <Compare items={waiting} format={seconds} shared label="Wachttijd voor de klant" />
        </Section>

        <Section title="Achter de schermen">
            <Intro>Elke meting heeft een eigen eenheid en een eigen schaal.</Intro>
            <Compare items={background} format={formatNumber} label="Metingen op de server" />
            <Callout tone="attention">Het geheugen groeit mee met het aantal producten. Bij 100.000 producten is een grotere server nodig.</Callout>
        </Section>

        <Section title="Hoe dit gemeten is">
            <Checks>
                <Check>Beide releases op dezelfde server, met een kopie van de database.</Check>
                <Check>Elke meting 30 keer herhaald, na 5 keer opwarmen.</Check>
                <Check status="skipped">Meten met meerdere klanten tegelijk.</Check>
            </Checks>
            <Details title="Server en instellingen">
                <ul>
                    <li>4 kernen, 8 GB geheugen, MariaDB 11.4.</li>
                    <li>Chromium met een vertraagde verbinding van 10 Mbit/s.</li>
                    <li>Waarden zijn medianen.</li>
                </ul>
            </Details>
        </Section>
    </Report>
);
