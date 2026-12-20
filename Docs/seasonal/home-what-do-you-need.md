# Home page: "What do you need?" section (parked for winter)

Removed from `index.html` on 2026-12-20 because the winter remote start panel at the top of the home page already shows the $700 price, so this section repeated it. It holds the two division cards (Automotive with the $700 price panel, Software with the code panel). The CSS it uses (`.divisionGrid`, `.divisionCard`, `.specArt`, `.codeArt`) is still in `style.css`.

To bring it back after winter: paste the block below into `index.html` where you want it (it originally sat directly after the hero `</section>`, before the "Remote starts in three steps" section), then run `npm run check`.

```html
        <section class="section tight" aria-labelledby="divisions-title">
            <div class="container">
                <div class="sectionHeading">
                    <p class="eyebrow">Two divisions, one business</p>
                    <h2 id="divisions-title">What do you need?</h2>
                </div>
                <div class="divisionGrid">
                    <article class="divisionCard">
                        <div class="divisionMedia" aria-hidden="true">
                            <div class="specArt">
                                <svg class="icon specIcon"><use href="/assets/icons.svg#i-snowflake"></use></svg>
                                <span class="specLabel">2-way remote start</span>
                                <span class="specValue">$700</span>
                                <span class="specLabel">starting price, installed</span>
                                <span class="specChips"><span>Gas</span><span>Diesel</span><span>Automatics</span></span>
                            </div>
                        </div>
                        <div class="divisionBody">
                            <p class="eyebrow"><svg class="icon" aria-hidden="true"><use href="/assets/icons.svg#i-car"></use></svg> Novixel Labs Automotive</p>
                            <h2>Remote starters &amp; vehicle accessories</h2>
                            <ul class="checkList">
                                <li>iDataStart 2-way remote start, from $700 installed</li>
                                <li>Gas and diesel, automatic transmissions</li>
                                <li>Dash cams, backup cameras, lighting, power and trailer wiring</li>
                                <li>Evening and weekend installs, mobile or shop-based</li>
                            </ul>
                            <div class="ctaRow">
                                <a class="btn primary" href="/contact/?intent=tech-support">Get a Remote Start Quote</a>
                                <a class="btn ghost" href="/auto/">See Automotive</a>
                            </div>
                        </div>
                    </article>

                    <article class="divisionCard">
                        <div class="divisionMedia" aria-hidden="true">
                            <div class="codeArt">
                                <div class="bar"><i></i><i></i><i></i></div>
                                <code><span class="c">// quotes.today()</span></code>
                                <code><span class="k">const</span> jobs = tracker.<span class="k">open</span>(<span class="s">"this week"</span>);</code>
                                <code><span class="k">await</span> quote.<span class="k">send</span>(customer, total);</code>
                                <code>dashboard.<span class="k">refresh</span>(); <span class="c">// no more spreadsheets</span></code>
                            </div>
                        </div>
                        <div class="divisionBody">
                            <p class="eyebrow"><svg class="icon" aria-hidden="true"><use href="/assets/icons.svg#i-code"></use></svg> Novixel Labs Software</p>
                            <h2>Custom software for local businesses</h2>
                            <ul class="checkList">
                                <li>Job and order trackers built around how you work</li>
                                <li>Quoting tools, dashboards and reports</li>
                                <li>Websites and integrations between the tools you already use</li>
                                <li>Built by someone local you can actually meet</li>
                            </ul>
                            <div class="ctaRow">
                                <a class="btn primary" href="/contact/?intent=custom-software">Discuss a Project</a>
                                <a class="btn ghost" href="/software/">See Software</a>
                            </div>
                        </div>
                    </article>
                </div>
            </div>
        </section>
```
