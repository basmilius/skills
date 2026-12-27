import { Card, Chart, Figure, Figures, Intro, Lead, Plot, Progress, Report, Row, Rows, Section, Status, Step, Steps } from 'html-report';

const weeks = [
    { week: 'w35', done: 3, planned: 4 },
    { week: 'w36', done: 8, planned: 9 },
    { week: 'w37', done: 14, planned: 15 },
    { week: 'w38', done: 19, planned: 20 },
    { week: 'w39', done: 23, planned: 26 },
    { week: 'w40', done: 29, planned: 32 },
    { week: 'w41', done: 33, planned: 38 },
    { week: 'w42', done: 36, planned: 44 },
    { week: 'w43', done: 40, planned: 50 }
];

const milestones = [
    {
        title: 'Energiemeter uitlezen',
        note: 'Opgeleverd 12 september.',
        items: [
            { label: 'P1-poort uitlezen', state: 'done' },
            { label: 'Gas en water toevoegen', state: 'done' },
            { label: 'Historie per kwartier bewaren', state: 'done' },
            { label: 'Meterstanden controleren tegen de factuur', state: 'done' }
        ]
    },
    {
        title: 'Flows voor zonnepanelen',
        note: 'Opgeleverd 10 oktober.',
        items: [
            { label: 'Kaart: opbrengst boven een grens', state: 'done' },
            { label: 'Kaart: teruglevering begint', state: 'done' },
            { label: 'Voorbeeldflow voor de boiler', state: 'done' },
            { label: 'Kaart: verwachte opbrengst morgen', state: 'skipped', note: 'De weerdienst levert geen instraling per uur.' }
        ]
    },
    {
        title: 'Warmtepomp koppelen',
        note: 'Gepland 7 november, verwacht 21 november.',
        items: [
            { label: 'Koppelen via de cloud-API', state: 'done' },
            { label: 'Temperaturen uitlezen', state: 'done' },
            { label: 'Storingen als melding', state: 'review', note: 'Gebouwd, wacht op een test met een echte storing.' },
            { label: 'Stand van de boiler instellen', state: 'active' },
            { label: 'Lokale API gebruiken', state: 'blocked', note: 'Wacht op de firmware van de leverancier.' },
            { label: 'Verbruik per dag', state: 'planned' },
            { label: 'Handleiding', state: 'planned' }
        ]
    },
    {
        title: 'Dashboard en inzichten',
        note: 'Gepland 12 december.',
        items: [
            { label: 'Ontwerp van de startpagina', state: 'active' },
            { label: 'Grafiek per dag, week en maand', state: 'planned' },
            { label: 'Kosten per apparaat', state: 'planned' },
            { label: 'Vergelijken met vorig jaar', state: 'planned' },
            { label: 'Exporteren naar CSV', state: 'planned' }
        ]
    }
];

export default (
    <Report
        title="Voortgang oktober 2026"
        kind="Statusrapport"
        model="Claude Opus 5.5"
        lang="nl"
        meta="27 oktober 2026 · sprint 14 van 18 · vorige rapportage 29 september"
        brand={{ name: 'Groenhuis', color: '#2f7d4f' }}
    >
        <Lead>
            <p>Twee van de vier mijlpalen zijn af. De koppeling met de warmtepomp loopt twee weken uit, omdat de leverancier een firmware-update heeft uitgesteld.</p>
        </Lead>
        <Figures>
            <Figure value="9 / 19" label="onderdelen klaar" delta="+3" trend="good" />
            <Figure value="2 / 4" label="mijlpalen" />
            <Figure value="2 wk" label="uitloop" delta="1 risico" trend="bad" />
        </Figures>

        <Section title="Mijlpalen">
            <Progress parts={milestones} />
        </Section>

        <Section title="Tempo">
            <Intro>Afgeronde taken per week, cumulatief, tegen de planning.</Intro>
            <Plot>
                <Chart.Root data={weeks} x="week" xScale="band" y={{ min: 0 }} label="Afgeronde taken per week" height={220}>
                    <Chart.Grid />
                    <Chart.XAxis />
                    <Chart.YAxis />
                    <Chart.Line value="planned" label="Planning" tone="muted" dashed />
                    <Chart.Area value="done" label="Gedaan" tone="accent" />
                    <Chart.Tooltip />
                    <Chart.Legend />
                </Chart.Root>
            </Plot>
        </Section>

        <Section title="Risico's">
            <Rows>
                <Row title="Firmware van de warmtepomp blijft uit" end={<Status tone="error">Hoog</Status>}>
                    Zonder de update ontbreekt de lokale API. Terugvaloptie is de cloud-API, met 30 s vertraging.
                </Row>
                <Row title="Homey Pro 2023 heeft te weinig geheugen voor de grafieken" end={<Status tone="warn">Midden</Status>}>
                    Gemeten 84% bij 30 dagen historie. Aggregeren per uur halveert dat.
                </Row>
            </Rows>
            <Card title="Beslissing nodig vóór 1 november">
                <p>Doorgaan met de cloud-API als tussenoplossing, of wachten op de firmware? Doorgaan haalt de uitloop terug naar één week.</p>
            </Card>
        </Section>

        <Section title="Volgende stappen">
            <Steps>
                <Step title="Cloud-API als terugvaloptie inbouwen, alleen bij akkoord op de beslissing." done="de warmtepomp via de cloud-API reageert." />
                <Step title="Historie per uur aggregeren." done="het geheugen onder 60% blijft." />
                <Step title="Dashboard-ontwerp testen bij drie gebruikers in week 45." done="alle drie de sessies verwerkt zijn." />
            </Steps>
        </Section>
    </Report>
);
