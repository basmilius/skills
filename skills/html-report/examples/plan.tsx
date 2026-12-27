import { Decision, Decisions, Figure, Figures, Finding, Findings, Lead, Phase, Phases, Ref, Report, Section, Shot, Shots, Status, Table } from 'html-report';

export default (
    <Report
        title="Reserveren per vestiging"
        kind="Plan"
        model="Claude Opus 5.6"
        lang="nl"
        meta="27 december 2026 · proef in drie vestigingen · app en balie"
        brand={{ name: 'Leeszaal', color: '#a3386c', icon: 'library' }}
        repos={{ app: 'https://github.com/example/leeszaal-app', balie: 'https://github.com/example/leeszaal-balie' }}
    >
        <Lead>
            <p>De proef loopt, maar twee lezers kunnen nog dezelfde plek in de rij krijgen. Los dat eerst op. Daarna wacht het bericht aan de lezer op een keuze van jou.</p>
        </Lead>
        <Figures>
            <Figure value="209" label="reserveringen" delta="+22 deze week" trend="good" />
            <Figure value="22" label="boeken te laat" delta="1 minder" trend="good" />
            <Figure value="2" label="keuzes open" />
        </Figures>

        <Section title="Wat ik van je nodig heb" id="keuzes" toc="Keuzes">
            <Decisions>
                <Decision
                    title="Hoe lang houden we een boek vast?"
                    options={[
                        { title: 'Drie dagen', note: 'Meer boeken in omloop, maar krap voor wie werkt.' },
                        { title: 'Zeven dagen', note: 'Past bij wie één keer per week komt.' },
                        { title: 'Tot de lezer afzegt', note: 'Zoals nu. In Waterwijk is één op de vijf boeken te laat.' }
                    ]}
                    advice="Zeven dagen"
                    blocks="Fase 4, het bericht aan de lezer."
                >
                    Nu blijft een boek op de plank tot een medewerker het opruimt.
                </Decision>
                <Decision
                    title="Wie mag een wachtrij aanpassen?"
                    options={[
                        { title: 'Elke medewerker', note: 'De app houdt bij wie het deed.' },
                        { title: 'Alleen de beheerder', note: 'Veiliger, maar de balie moet dan vaker bellen.' }
                    ]}
                    advice="Elke medewerker"
                >
                    Soms moet een school voorgaan.
                </Decision>
                <Decision title="Mag je reserveren zonder pas?" answer="Nee">
                    Zonder pas kun je het boek ook niet meenemen. Verwerkt in <Ref pr={204} state="merged" />.
                </Decision>
            </Decisions>
        </Section>

        <Section title="Volgorde van bouwen" id="volgorde" toc="Volgorde">
            <Phases>
                <Phase id="plank" title="Plank per vestiging" effort="S" state="done">
                    Elke vestiging heeft een eigen plank voor reserveringen.
                </Phase>
                <Phase id="plek" title="Dubbele plek oplossen" effort="S" after="plank" state="active" done="tien reserveringen tegelijk tien verschillende plekken geven.">
                    De code staat klaar in <Ref pr={209} state="open" /> en wacht op een review.
                </Phase>
                <Phase id="vrijgeven" title="Plank vrijgeven" effort="S" after="plank" done="een afgezegd boek binnen een minuut op de lijst van de balie staat.">
                    Staat los van de wachtrij en kan er dus naast.
                </Phase>
                <Phase id="bericht" title="Bericht aan de lezer" effort="M" after={['plek', 'vrijgeven']} done="het bericht binnen een minuut na het klaarzetten aankomt.">
                    Wacht ook op je keuze over de termijn.
                </Phase>
                <Phase title="Lenen tussen vestigingen" effort="L" after="bericht" verdict="maybe">
                    Pas zinvol als de cijfers laten zien dat lezers erom vragen.
                </Phase>
                <Phase title="Boeken laten bezorgen" verdict="skip">
                    Vraagt een koerier en levert weinig op.
                </Phase>
            </Phases>
        </Section>

        <Section title="Zo ziet het eruit" id="schermen" toc="Schermen">
            <Shots>
                <Shot frame="phone" src="plan/books-light.webp" dark="plan/books-dark.webp" alt="Mijn boeken" caption="Per boek zie je wanneer het klaarligt." />
                <Shot frame="phone" src="plan/branch-light.webp" dark="plan/branch-dark.webp" alt="Vestiging kiezen" caption="De snelste vestiging staat bovenaan." />
            </Shots>
            <Shot
                frame="window"
                title="Leeszaal balie"
                src="plan/desk-light.webp"
                dark="plan/desk-dark.webp"
                alt="Boeken klaarzetten aan de balie"
                caption={
                    <>
                        De balie werkt één lijst af. Gebouwd in <Ref repo="balie" pr={31} state="merged" />.
                    </>
                }
            />
        </Section>

        <Section title="Bevindingen uit de proef" id="bevindingen" toc="Bevindingen">
            <Findings>
                <Finding
                    title="Twee lezers krijgen dezelfde plek"
                    value={5}
                    effort="S"
                    end={<Status tone="ok">Nagespeeld</Status>}
                    fix="Laat de database het nummer uitdelen."
                    where={[<Ref file="src/queue/position.ts:48" />, <Ref issue={118} />]}
                >
                    Tien reserveringen tegelijk gaven drie keer plek 4. Sinds <Ref commit="a9750886a41c" />.
                </Finding>
                <Finding title="Een afgezegd boek blijft op de plank" value={4} effort="S" fix="Zet het boek terug zodra de lezer afzegt." where={<Ref file="src/shelf/release.ts:12-30" />}>
                    Afzeggen haalt de lezer uit de rij, maar de plank hoort het niet.
                </Finding>
            </Findings>
        </Section>

        <Section title="Werk en stand" id="werk" toc="Werk">
            <Table
                label="Werk per onderdeel"
                groupBy="part"
                columns={[
                    { key: 'name', label: 'Onderdeel' },
                    { key: 'who', label: 'Wie' },
                    { key: 'state', label: 'Stand', type: 'status', tones: { Klaar: 'ok', Bezig: 'accent', Wacht: 'warn' } },
                    { key: 'hours', label: 'Uren', type: 'number', total: true }
                ]}
                rows={[
                    { part: 'App', name: 'Mijn boeken', who: 'Sanne', state: 'Klaar', hours: 18 },
                    { part: 'App', name: 'Vestiging kiezen', note: 'Ook zonder locatie', who: 'Sanne', state: 'Bezig', hours: 11 },
                    { part: 'Balie', name: 'Boeken klaarzetten', who: 'Joris', state: 'Bezig', hours: 24 },
                    { part: 'Balie', name: 'Etiket printen', who: 'Joris', state: 'Wacht', hours: 6 }
                ]}
            />
        </Section>

        <Section title="Naast andere systemen" id="vergelijking" toc="Vergelijking">
            <Table
                label="Leeszaal naast andere systemen"
                columns={[
                    { key: 'name', label: 'Kan het' },
                    { key: 'leeszaal', label: 'Leeszaal', type: 'mark', own: true },
                    { key: 'plankwijs', label: 'Plankwijs', type: 'mark' },
                    { key: 'biebdesk', label: 'Biebdesk', type: 'mark' }
                ]}
                rows={[
                    { name: 'Plek in de rij zien', leeszaal: true, plankwijs: 'partial', biebdesk: false },
                    { name: 'Vestiging kiezen', leeszaal: true, plankwijs: true, biebdesk: true },
                    { name: 'Termijn instellen', leeszaal: false, plankwijs: { mark: true, note: 'per vestiging' }, biebdesk: 'partial' },
                    { name: 'Lijst voor de balie', leeszaal: true, plankwijs: false }
                ]}
            />
        </Section>
    </Report>
);
