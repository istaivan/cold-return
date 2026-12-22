// Cold Return • War Council oratory. A leader's address when a comet is launched: eight beats, each with a camera shot.
// Every line is fixed text, chosen by hash and never assembled, so each can be pre-rendered in each species' voice
// (live/speech/voice/<voice>/<id>.opus, built by tools/orate.mjs through Polyasset `orate`).
// Quotes come from public-domain texts. The `v` field records the edition each was checked against (tools/verify_quotes.py).
// Original lines are written for this game in early modern diction. Their Cold War stance ("we will bury you") is
// rhetoric between two invented peoples.
import {byId} from '../comet/catalog.js'
import {ALL_BATTLE_QUOTES} from '../fleet/quotes.js'
import {voiceFor,hailPrefix,CLADES,DOCTRINES} from '../fauna/clades.js'
import {plan,registerFor,timeline,intensity} from './prosody.js'
import {COMEBACKS,say as comebackSay} from './comebacks.js'
// v0.55: three body-plan voices join the world voices (beast for land animals, insect, avian)
export const VOICES=['ice','ocean','volcanic','cloud','beast','insect','avian','crew','machine']
const ALL=['ice','ocean','volcanic','cloud','beast','insect','avian','machine'],RIVALS=['ice','ocean','volcanic','cloud','beast','insect','avian','machine'],CREW=['crew']
const HOME=['ice','beast','insect','avian'],WORLD=['ice','ocean','volcanic','cloud']
const L=(t,voices=ALL)=>({t,voices})
export const lines={
 // 1 HAIL: the dwarf always speaks in the ice voice; the inner world's voice follows its species
 'h0.0':L('Hear me, children of the long winter!',HOME),
 'h0.1':L('Kin of the cold crust, hear me!',HOME),
 'h0.2':L('People of the wandering world, lift up your eyes!',HOME),
 'h0.3':L('Hear me, you who were cast out to the edge of the light!',HOME),
 'h0.4':L('Children of the outer dark, attend!',HOME),
 'h0.5':L('Citizens of the frost frontier, stand to your banners!',HOME),
 'h0.6':L('Wardens of the ice vaults, assemble and bear witness!',HOME),
 'h0.7':L('Keepers of the cold hearth, look starward this hour!',HOME),
 'h.ocean.0':L('Hear me, children of the warm deep!',WORLD),
 'h.ocean.1':L('Tides of the inner sea, rise and hear me!',WORLD),
 'h.ocean.2':L('People of the sunlit waters, attend!',WORLD),
 'h.ocean.3':L('Lords of the thermal vents, rise upon the swell!',WORLD),
 'h.ocean.4':L('Navigators of the pelagic crown, hear our decree!',WORLD),
 'h.volcanic.0':L('Hear me, children of the burning stone!',WORLD),
 'h.volcanic.1':L('Forge-born, hear me over the roar of the mountains!',WORLD),
 'h.volcanic.2':L('People of fire and basalt, attend!',WORLD),
 'h.volcanic.3':L('Iron-shelled legions of the caldera, stand firm!',WORLD),
 'h.volcanic.4':L('Founders of the furnace peaks, witness our iron will!',WORLD),
 'h.cloud.0':L('Hear me, drifters of the high air!',WORLD),
 'h.cloud.1':L('Children of the storm banks, hear me!',WORLD),
 'h.cloud.2':L('People of the upper wind, attend!',WORLD),
 'h.cloud.3':L('Sovereigns of the buoyant spires, gather on the windward road!',WORLD),
 'h.cloud.4':L('Sky-faring houses of the amber gale, attend this council!',WORLD),
 // v0.55 new worlds (desert, jungle, crystal) and body plans (beast, insect, avian)
 'h.desert.0':L('Hear me, children of the endless dunes!',WORLD),
 'h.desert.1':L('People of the burning sand, attend!',WORLD),
 'h.desert.2':L('Wanderers of the dry seas, stand to your banners!',WORLD),
 'h.jungle.0':L('Hear me, children of the green deep!',WORLD),
 'h.jungle.1':L('People of the canopy and the root, attend!',WORLD),
 'h.jungle.2':L('Dwellers in the endless forest, rise and hear me!',WORLD),
 'h.crystal.0':L('Hear me, children of the singing glass!',WORLD),
 'h.crystal.1':L('People of the lattice, ring and hear me!',WORLD),
 'h.crystal.2':L('Facets of one stone, attend!',WORLD),
 'h.beast.0':L('Hear me, pack of the long hunt!',['beast']),
 'h.beast.1':L('Herd and pride and pack, lift up your heads!',['beast']),
 'h.beast.2':L('Claw and hoof and horn, attend!',['beast']),
 'h.beast.3':L('Children of the hunting plains, hear me!',['beast']),
 'h.insect.0':L('Hear me, brood of the deep hive!',['insect']),
 'h.insect.1':L('Workers, soldiers, drones: attend the Queen!',['insect']),
 'h.insect.2':L('All castes, all chambers: listen.',['insect']),
 'h.insect.3':L('Swarm of the warm stone, rise and hear!',['insect']),
 'h.avian.0':L('Hear me, flock of the high winds!',['avian']),
 'h.avian.1':L('Wings of the open sky, gather on the cliffs!',['avian']),
 'h.avian.2':L('Talon and feather, attend!',['avian']),
 'h.avian.3':L('Children of the aerie, lift your eyes!',['avian']),
 'h.machine.0':L('Units of the inner world, receive.',['machine']),
 'h.machine.1':L('All processes: attend to this transmission.',['machine']),
 'h.machine.2':L('Hear us, children of the forge that never sleeps.',['machine']),
 'h.machine.3':L('Synchronize all chassis. The strategic calculus is signed.',['machine']),
 'h.machine.4':L('Directive broadcast across all nodes: witness our geometry.',['machine']),
 // 2 STATE of the war
 'st.first.0':L('For a thousand winters they have called us an error. Today we answer in a language even they can read.'),
 'st.first.1':L('This is the first stone. It will not be the last.'),
 'st.first.2':L('They asked us to keep our distance. We have kept it, and now the distance comes to them.'),
 'st.ahead.0':L('Their walls are cracking. Their prayers grow louder. Good.'),
 'st.ahead.1':L('We have bloodied them, and the blood has made them humble. Let us make them humbler still.'),
 'st.ahead.2':L('The tide is ours. Do not slacken. Mercy is a debt we cannot yet afford.'),
 'st.behind.0':L('They have wounded us. Wounds close. Graves do not.'),
 'st.behind.1':L('We are hurt, and the hurt has made us hard. Let them learn what they have tempered.'),
 'st.behind.2':L('They think us broken. A broken blade still cuts.'),
 'st.even.0':L('The scales hang level. Let this stone tip them.'),
 'st.even.1':L('Blow for blow we stand. Now strike the blow they cannot stand.'),
 'st.even.2':L('Neither side has given ground. Let this be the hour that one side does.'),
 'st.desperate.0':L('If this be our last stone, let it be remembered.'),
 'st.desperate.1':L('We stand upon the lip of the grave. Then let us throw the earth upon them first.'),
 'st.dominant.0':L('One more stone, and the long winter ends in our favour.'),
 'st.dominant.1':L('They are on their knees. Let this teach them to lie down.'),
 'st.polar.0':L('We do not come at them along the plane of their little world. We fall from above, as judgement falls.'),
 'st.longwar.0':L('Our grandfathers began this war. Our grandchildren shall read how we finished it.'),
 'st.longwar.1':L('Centuries have passed between our stones. Let none say we have forgotten.'),
 // 4 PAYLOAD (Rime, Bloom, Ember, Veil)
 'p.0.0':L('We send them Rime: a mountain of old ice, as patient as the dark that made it.'),
 'p.0.1':L('Let Rime go forth. What winter cannot win by siege, it wins by weight.'),
 'p.0.2':L('This is Rime, the plain truth of ice. No shield was ever forged that stops a falling mountain.'),
 'p.1.0':L('We send them Bloom. Let them dream our dreams, and wake as something other than they were.'),
 'p.1.1':L('Bloom rides this comet: a seed that does not ask leave of the soil.'),
 'p.1.2':L('Let Bloom be sown in their sky. What grows there shall be ours, and shall remember us.'),
 'p.2.0':L('We send them Ember, a heart of stone that never learned to cool.'),
 'p.2.1':L('Ember goes forth. Their mines shall glow a while, and then be dark forever.'),
 'p.2.2':L('Here is fire wrapped in ice, a gift that burns the hand that opens it.'),
 'p.3.0':L('We send them Veil: a mist their shields cannot see, a thief that reads their secrets as it dies.'),
 'p.3.1':L('Veil goes softly. It knocks upon no wall. It simply walks through.'),
 'p.3.2':L('Let Veil fall like a whisper in their councils. What it learns, we learn.'),
 // 5 COMET CLASS (live/comet/catalog.js)
 'c.jfc':L('A Jupiter-family comet, short of year and quick of temper. It knows the road, and it does not tire.'),
 'c.encke':L('An Encke-type comet, the swiftest of its kind, that circles thrice ere others turn but once.'),
 'c.halley':L('A Halley-type comet, that returns as kings return: late, and in fire, and not to be denied.'),
 'c.oort':L('An Oort cloud comet, out of the outermost dark, older than their oldest god, and colder.'),
 'c.kreutz':L('A sungrazer, that kisses their star and comes away burning. Let them look up and know what it has kissed.'),
 'c.mbc':L('A main-belt comet, a stone that learned to weep. Its tears are dust, and they shall drown in it.'),
 'c.binary':L('A binary comet, two bodies bound as one. Like us and our resolve, they will not be parted.'),
 'c.centaur':L('An active centaur, half stone and half storm, that rages where no sun has right to wake it.'),
 'c.megaburst':L('A comet given to sudden wrath. A hundred thousandfold it flares, as we shall flare upon them.'),
 'c.fragment':L('A fragmenting comet. Let it break. Each piece shall find its own city.'),
 'c.interstellar':L('A stranger from another star, that owes no loyalty to theirs, and asks for none.'),
 'c.oumuamua':L('A thing with no tail and no name, that moves as though a hand unseen were pushing it. Let them wonder whose.'),
 'c.manx':L('A Manx comet, tailless and stony, that comes without a herald and leaves without a trace.'),
 'c.damocloid':L('A Damocloid, a dead comet, dark as a closed eye. It sees nothing, and it does not need to.'),
 'c.dark':L('A dark comet, that wears no coma and casts no light. It shall be upon them before their watchmen wake.'),
 'c.blue':L('A blue comet, breathing the cold breath of carbon and of nitrogen, a lamp from the deep end of night.'),
 'c.green':L('A green comet, crowned in the pale fire of carbon. They shall call it beautiful, until it falls.'),
 'c.giant':L('A giant among comets: five and twenty leagues of frozen will.'),
 'c.rock':L('A rock comet, stone that burns when the light draws near. Let it teach them that even stone has fire.'),
 'c.hyper':L('A hyperactive comet, that gives of itself more than its body holds. So shall we give, until they are buried.'),
 'c.antitail':L('An anti-tail comet, whose spike points back toward the light, as our spear points toward their heart.'),
 'c.fallen':L('A falling body, one of the countless that rain upon young stars. We have merely chosen where it falls.'),
 // 6 THE COLD WAR LINE + v0.53 SERENDIPITY ERA & EVENT RHETORIC
 'b.0':L('We will bury you.'),
 'b.1':L('We shall bury you, and plant our winter on your grave.'),
 'b.2':L('Your children\'s children shall dig for your name, and not find it.'),
 'b.3':L('We need not hate you. We need only outlast you.'),
 'b.4':L('Live beside us? Aye, as the frost lives beside the flower.'),
 'b.5':L('You ask for peace. We shall give you peace: the deep peace of the buried.'),
 'b.6':L('Every comet we send is a letter. This one says: the answer is no.'),
 'b.7':L('You built your houses on the sunward side of history. History has turned.'),
 'b.8':L('Raise your shields, then. We have all the time there is.'),
 'b.9':L('We will not argue with you. We will outlive you.'),
 'b.10':L('Your senators debate tariffs while the sky itself marches toward their roof.'),
 'b.11':L('Keep your diplomats. Gravity is a far more honest ambassador.'),
 'b.12':L('We asked for a border treaty. You offered contempt. Accept our revised map.'),
 'b.13':L('No empire on a warm rock endures when the outer dark learns arithmetic.'),
 'b.14':L('Look well upon our ranks and our engines. Every bolt was cast to settle your pride.'),
 // v0.53 Serendipity & Event-driven situational beats
 'era.stone.0':L('We need no idle gadgets nor gilded toys. Old ice and patient gravity are counsel enough.'),
 'era.stone.1':L('Let theorists chase phantoms. A falling mountain of snow needs no improvement.'),
 'era.atomic.0':L('We have split the atom and raised our silos. Let both rocket fire and comet ice answer them.'),
 'era.atomic.1':L('Our mobile batteries roll before you today: atom-tipped spears beside the old winter.'),
 'era.ion.0':L('Our ion-driven ships now walk the dark between worlds. The century of slow sieges is ending.'),
 'era.ion.1':L('Three millennia of engineering stand in these ranks: railguns, orbital rings, and merciless geometry.'),
 'era.warp.0':L('Our suspensor floats glide above the grand road, and our starfleet bends the very miles between stars.'),
 'era.warp.1':L('What once took ten generations of coasting our vanguard now crosses before a child grows gray.'),
 'ev.intercept.0':L('Our tug-ships met this wanderer out in the deep belt and bent its spine squarely at their heart.'),
 'ev.intercept.1':L('This stone never belonged to our orbit. Our captains seized it in flight and gave it their address.'),
 'ev.deflected.0':L('They shattered our last messenger with atom-fire. Good! Then we shall fill their sky until their silos run dry.'),
 'ev.battlewin.0':L('Their proud armada broke against our formations. Now let their homeworld hear the sequel.'),
 'ev.battleloss.0':L('Our ships paid dear in the last engagement. This comet carries the receipt, with interest.'),
 'ev.colonies.0':L('Our banners fly upon distant moons and asteroid belts. No single strike can unmake us now.'),
 'ev.phage.0':L('Their dream-spores twisted our very flesh, yet we stand taller in our new shape! Let them behold what they have made!'),
 'ev.phage.1':L('Their bio-phage bloom rewrote our bones and crowned our ranks in alien fire. Now our mutated host answers in kind!'),
 'ev.ftl.0':L('The warp lanes stand open across neighboring stars. This winter no longer belongs to one sun alone!'),
 'ev.ftl.1':L('Our starfleet has crossed the light-years to claim new suns. Let the inner world tremble across every star on the chart!'),
 // v0.55 STARBASES: the speaker's newest station
 'sb.picket.0':L('Our picket stations watch the dark. Nothing they launch shall come unseen.'),
 'sb.bastion.0':L('Our bastions ring the sky with fire. Let their stones break upon them.'),
 'sb.yard.0':L('Our shipyards never sleep. For every hull they burn, we lay down two.'),
 'sb.tug.0':L('Our tug docks reach into the deep and drag the winter home.'),
 'sb.mirror.0':L('Our mirrors gather the light of our sun and make of it a blade.'),
 'sb.driver.0':L('Our mass drivers sing, and every note is a mountain thrown.'),
 'sb.ark.0':L('Our arks carry the seed of our people. Strike the world, and we endure in orbit.'),
 'sb.gate.0':L('Our gate stands open. The road between the stars is ours.'),
 // v0.55 STRATAGEMS: the trick riding on this comet
 'sg.sling.0':L('We have sent this stone around the giant, and the giant has lent it strength.'),
 'sg.decoy.0':L('They will see a hundred stones. Only one is real. Let them choose.'),
 'sg.dark.0':L('We have dressed this comet in soot. It comes without a light, as death comes.'),
 'sg.frag.0':L('One stone is a blow. A shower of stones is a season.'),
 'sg.dive.0':L('We sent it starward first, to wake it. Now it burns the whole way down.'),
 'sg.feint.0':L('Let them spend their fire upon a shadow. The true stone follows in the dark.'),
 'sg.truce.0':L('We offered them a truce. Let history record that we offered.'),
 'sg.truce.1':L('The truce is ended. We have mended our walls, and sharpened what lies behind them.'),
 'sg.sabotage.0':L('Our agents walked their foundries. Their ore now feeds our forges.'),
 // v0.55 DOCTRINE: the mind of the body plan
 'cl.tide.0':L('The tide does not hurry. The tide arrives.'),
 'cl.tide.1':L('Patience is a current. It has carried this stone to their door.'),
 'cl.pack.0':L('We have smelled their weakness. The pack does not wait.'),
 'cl.pack.1':L('The weak one always falls behind. We have marked which one it is.'),
 'cl.herd.0':L('Close the ring. Horns outward. Let them break upon us.'),
 'cl.herd.1':L('We do not scatter. We stand together, and the ground shakes.'),
 'cl.hive.0':L('The hive does not grieve the one. The hive is the one.'),
 'cl.hive.1':L('We are many, and the many do not tire.'),
 'cl.aerie.0':L('From the high air we see everything. From the high air we strike.'),
 'cl.aerie.1':L('We stoop once, and once is enough.'),
 'cl.drift.0':L('We drift, and we spread, and we are everywhere before they know it.'),
 'cl.drift.1':L('No wall can hold the wind. No fleet can hold the spore.'),
 'cl.stone.0':L('We are patient as stone, for we are stone.'),
 'cl.stone.1':L('Mountains do not argue. They wait, and then they fall.'),
 'cl.calculus.0':L('Probability of their survival: falling. Proceed.',['machine']),
 'cl.calculus.1':L('We have modelled your next move. It has already failed.',['machine']),
 // v0.55 THE WAR BETWEEN STARS (both sides hold FTL)
 'ftl.both.0':L('They too have crossed the dark between the stars. Now the war has no edges.'),
 'ftl.both.1':L('Two fleets, many suns. Let every star on the chart learn our name.'),
 'ftl.claim.0':L('We have planted our banner beneath a foreign sun.'),
 'ftl.lost.0':L('They have taken a sun from us. We shall take it back, and another for our trouble.'),
 'ftl.gate.0':L('Through the gate we throw the winter of another star.'),
 'ftl.siege.0':L('Their colony burns beneath a sun they do not own.'),
 // v0.55 MOONS and event particulars
 'mo.0':L('Our moons are fortresses now, and every one of them a wall.'),
 'mo.1':L('We have mined their moons hollow and filled them with resolve.'),
 'ev.weak.0':L('We have learned what they fear. This comet carries exactly that.'),
 'ev.resist.0':L('They say their walls are proof against this. We shall see whose proof is better.'),
 'ev.hurt.0':L('They struck us hard. The wound is fresh, and so is our answer.'),
 'ev.hit.0':L('Our last stone broke their crust. Let this one find the wound.'),
 'ev.missile.0':L('Their missiles fell upon our mines. Our answer does not need a warhead.'),
 'ev.shield.0':L('They hide behind their shields. Shields are a promise. Mountains keep theirs.'),
 'ev.base.0':L('They have raised fortresses in our sky. A fortress is a target that cannot run.'),
 // v0.56 colonies, exile and the fleets that regroup
 'ev.exile.0':L('Our homeworld is silent, but its children are not. From the colonies, we answer.'),
 'ev.exile.1':L('They broke our world. They did not break our people. We speak now from under other skies.'),
 'ev.retake.0':L('We have come home. The world they buried, we have dug back out of the ice.'),
 'ev.boom.0':L('Our colonies swell with new life. Every child born under a foreign sky remembers the long winter.'),
 'ev.regroup.0':L('Our scattered ships have found each other in the dark. They are fewer now, and they are angrier.'),
 // v0.58 STRAY COMETS: wanderers that belonged to no one (live/src/strays.js). The council lines, in every voice:
 'ev.stray.them.0':L('Even the sky makes war on them. A comet that no one sent has struck their world.'),
 'ev.stray.us.0':L('The sky itself has struck us. We did not choose this wound, but we choose our answer.'),
 'ev.stray.young.0':L('We live in a young system, where the cloud still falls. Let them learn to fear the sky, as we have.'),
 // and the bridge crew watching a stray come in (the cutscene in live/stray/view.js):
 'st.c.0':L('Contact. A stray from the deep cloud. It is not ours, and it is not theirs.',CREW),
 'st.c.1':L('Nobody threw this one. It has been falling since before either world had a name.',CREW),
 'st.c.hit':L('Impact. Confirmed impact.',CREW),
 'st.c.moon':L('It struck the moon. Look at that plume.',CREW),
 'st.c.ring':L('The moon is breaking up. It will be a ring by morning.',CREW),
 'st.c.giant':L('Dark scars in the cloud tops, wider than a world.',CREW),
 'st.c.base':L('The starbase is breaking apart. Get the crews off it.',CREW),
 'st.c.fleet':L('Debris crossing the anchorage. Brace, all ships.',CREW),
 'st.c.mines':L('We have lost the mining rock. The whole thing shattered.',CREW),
 'st.c.home':L('It is coming down on the homeworld. No one sent it, and no one can stop it.',CREW),
 'st.c.rival':L('It is going to hit them. No one sent it, and no one can stop it.',CREW),
 'st.c.split':L('The world is splitting in two. Nothing on it is alive.',CREW),
 'st.c.extinct':L('The sky is on fire from pole to pole. This is how the great beasts died.',CREW),
 'st.c.young':L('The cloud is still falling. This system is young, and it will not stop.',CREW),
 // v0.59 NEAR MISSES AND REVERSALS (live/src/fortune.js): the leader mocks the miss, the high command reports it,
 // and the crowd laughs (live/speech/laugh/<voice>.opus). Fifty real comebacks follow (live/speech/comebacks.js).
 'nm.lead.0':L('Was that it? Was that their best shot? Somebody tell them we are the big round thing in the middle.'),
 'nm.lead.1':L('They threw a mountain across the dark, and it missed. Somewhere over there, an engineer is updating his résumé.'),
 'nm.lead.2':L('Citizens, the sky has spoken, and the sky said: not today.'),
 'nm.lead.3':L('We have received their gift. We shall now return it to the sender, with postage paid and a little extra speed.'),
 'nm.lead.4':L('They aimed at our capital and hit nothing but a great deal of empty space. I congratulate the empty space on its victory.'),
 'nm.lead.5':L('My friends, I have never been so happy to be insulted by a rock.'),
 'nm.lead.6':L('Let it be written: on this day, the universe flinched, and we did not.'),
 'nm.lead.7':L('They will tell their children about the comet that nearly hit us. We will tell ours about the one that hit them back.'),
 'nm.cmd.0':L('Admiral here. Miss distance confirmed. I have had closer shaves with a razor.'),
 'nm.cmd.1':L('High command reports: their targeting computer appears to be a wet stone with a hopeful attitude.'),
 'nm.cmd.2':L('Tug crews have the comet on a line. Request permission to send it home where it belongs.'),
 'nm.cmd.3':L('Sir, the comet missed by a few thousand kilometres. On the scale of the universe, that is rude.'),
 'nm.cmd.4':L('All stations: stand down from panic. Resume ordinary levels of dread.'),
 'nm.rev.0':L('Reversal of fortune. The comet they threw at us is going back the way it came, faster and in a much worse mood.'),
 'nm.rev.1':L('They should never have thrown a mountain at a people who know how to catch.'),
 'nm.them.0':L('You missed us. We will not be so careless. Your comet is coming home.'),
 ...Object.fromEntries(COMEBACKS.map((c,k)=>[c.id,L(comebackSay(c,k))])),
 // 4b THE FIRING SEQUENCE: crew callouts on the comms channel (Polyasset orate 'crew' = SAPI plus photoreal.radio)
 'k.0':L('Array at station. Nucleus acquired.',CREW),
 'k.1':L('Solution laid in.',CREW),
 'k.2':L('Tractors at full power.',CREW),
 'k.3':L('All stations: burn on my mark.',CREW),
 'k.4':L('Three.',CREW),
 'k.5':L('Two.',CREW),
 'k.6':L('One.',CREW),
 'k.7':L('Mark!',CREW),
 // 8 THE CRY
 'x0.0':L('Release the winter!',HOME),
 'x0.1':L('Let fly the ice!',HOME),
 'x0.2':L('For the long winter! Loose!',HOME),
 'x0.3':L('Send it home!',HOME),
 'x0.4':L('Let the frost march! Loose!',HOME),
 'x0.5':L('By crust and comet, deliver it!',HOME),
 'x1.0':L('Let the sky fall on them!',RIVALS),
 'x1.1':L('Loose the stone!',RIVALS),
 'x1.2':L('Burn them from the heavens!',RIVALS),
 'x1.3':L('Strike, and be remembered!',RIVALS),
 'x1.4':L('Raise the standards! Let fly!',RIVALS),
 'x1.5':L('Seal their orbit forever!',RIVALS)
}
// The canon. register: threat | rally | lament | mystic | philosophy | laconic | apocalypse.
// t is the exact text of the cited edition, w the work and locus, a the author, y the year, tr the translator.
// v is filled by tools/verify_quotes.py with the source file and match. Lines that are not yet verified are kept but never spoken.
export const quotes=[
 ['q.comets','Hung be the heavens with black, yield day to night! Comets, importing change of times and states, Brandish your crystal tresses in the sky.','Shakespeare','1 Henry VI 1.1',1591,'apocalypse'],
 ['q.beggars','When beggars die, there are no comets seen; The heavens themselves blaze forth the death of princes.','Shakespeare','Julius Caesar 2.2',1599,'apocalypse'],
 ['q.havoc','Cry Havoc! and let slip the dogs of war.','Shakespeare','Julius Caesar 3.1',1599,'threat'],
 ['q.winter','Now is the winter of our discontent Made glorious summer by this son of York.','Shakespeare','Richard III 1.1',1593,'rally'],
 ['q.tobe','To be, or not to be, that is the question.','Shakespeare','Hamlet 3.1',1600,'philosophy'],
 ['q.breach','Once more unto the breach, dear friends, once more.','Shakespeare','Henry V 3.1',1599,'rally'],
 ['q.fewhappy','We few, we happy few, we band of brothers.','Shakespeare','Henry V 4.3',1599,'rally'],
 ['q.blowwinds','Blow, winds, and crack your cheeks! Rage! Blow!','Shakespeare','King Lear 3.2',1606,'threat'],
 ['q.tomorrow','Tomorrow, and tomorrow, and tomorrow, Creeps in this petty pace from day to day.','Shakespeare','Macbeth 5.5',1606,'lament'],
 ['q.dreams','We are such stuff As dreams are made on; and our little life Is rounded with a sleep.','Shakespeare','The Tempest 4.1',1611,'mystic'],
 ['q.stars','The fault, dear Brutus, is not in our stars, But in ourselves, that we are underlings.','Shakespeare','Julius Caesar 1.2',1599,'philosophy'],
 ['q.cowards','Cowards die many times before their deaths; The valiant never taste of death but once.','Shakespeare','Julius Caesar 2.2',1599,'rally'],
 ['q.hellempty','Hell is empty, And all the devils are here.','Shakespeare','The Tempest 1.2',1611,'threat'],
 ['q.evil','The evil that men do lives after them; The good is oft interred with their bones.','Shakespeare','Julius Caesar 3.2',1599,'lament'],
 ['q.layon','Lay on, Macduff; And damn\'d be him that first cries, Hold, enough!','Shakespeare','Macbeth 5.8',1606,'threat'],
 ['q.double','Double, double toil and trouble; Fire burn, and cauldron bubble.','Shakespeare','Macbeth 4.1',1606,'threat'],
 ['q.plague','A plague o\' both your houses!','Shakespeare','Romeo and Juliet 3.1',1597,'threat'],
 ['q.fearnomore','Fear no more the heat o\' th\' sun, Nor the furious winter\'s rages.','Shakespeare','Cymbeline 4.2',1610,'lament'],
 ['q.northstar','But I am constant as the northern star.','Shakespeare','Julius Caesar 3.1',1599,'laconic'],
 ['q.worldelsewhere','There is a world elsewhere.','Shakespeare','Coriolanus 3.3',1608,'laconic'],
 ['q.museoffire','O for a Muse of fire, that would ascend The brightest heaven of invention!','Shakespeare','Henry V Prologue',1599,'rally'],
 ['q.kings','For God\'s sake, let us sit upon the ground And tell sad stories of the death of kings.','Shakespeare','Richard II 3.2',1595,'lament'],
 ['q.coldobstruction','Ay, but to die, and go we know not where; To lie in cold obstruction and to rot.','Shakespeare','Measure for Measure 3.1',1604,'lament'],
 ['q.winterwind','Blow, blow, thou winter wind, Thou art not so unkind As man\'s ingratitude.','Shakespeare','As You Like It 2.7',1599,'lament'],
 ['q.divinity','There\'s a divinity that shapes our ends, Rough-hew them how we will.','Shakespeare','Hamlet 5.2',1600,'mystic'],
 ['q.marble','Not marble, nor the gilded monuments Of princes, shall outlive this powerful rhyme.','Shakespeare','Sonnet 55',1609,'philosophy'],
 ['q.thousandships','Was this the face that launch\'d a thousand ships, And burnt the topless towers of Ilium?','Marlowe','Doctor Faustus',1592,'apocalypse'],
 ['q.thisishell','Why, this is hell, nor am I out of it.','Marlowe','Doctor Faustus',1592,'lament'],
 ['q.starsmove','The stars move still, time runs, the clock will strike.','Marlowe','Doctor Faustus',1592,'apocalypse'],
 ['q.fates','I hold the Fates bound fast in iron chains, And with my hand turn Fortune\'s wheel about.','Marlowe','Tamburlaine the Great, Part 1, 1.2',1587,'threat'],
 ['q.persepolis','Is it not passing brave to be a king, And ride in triumph through Persepolis?','Marlowe','Tamburlaine the Great, Part 1, 2.5',1587,'threat'],
 ['q.elements','Nature, that fram\'d us of four elements Warring within our breasts for regiment, Doth teach us all to have aspiring minds.','Marlowe','Tamburlaine the Great, Part 1, 2.7',1587,'philosophy'],
 ['q.wormwood','And there fell a great star from heaven, burning as it were a lamp, and it fell upon the third part of the rivers, and upon the fountains of waters; And the name of the star is called Wormwood.','King James Bible','Revelation 8:10-11',1611,'apocalypse'],
 ['q.lucifer','How art thou fallen from heaven, O Lucifer, son of the morning!','King James Bible','Isaiah 14:12',1611,'apocalypse'],
 ['q.pleiades','Canst thou bind the sweet influences of Pleiades, or loose the bands of Orion?','King James Bible','Job 38:31',1611,'mystic'],
 ['q.snowwool','He giveth snow like wool: he scattereth the hoarfrost like ashes. He casteth forth his ice like morsels: who can stand before his cold?','King James Bible','Psalm 147:16-17',1611,'threat'],
 ['q.wombice','Out of whose womb came the ice? and the hoary frost of heaven, who hath gendered it?','King James Bible','Job 38:29',1611,'mystic'],
 ['q.whirlwind','For they have sown the wind, and they shall reap the whirlwind.','King James Bible','Hosea 8:7',1611,'threat'],
 ['q.pride','Pride goeth before destruction, and an haughty spirit before a fall.','King James Bible','Proverbs 16:18',1611,'philosophy'],
 ['q.courses','The stars in their courses fought against Sisera.','King James Bible','Judges 5:20',1611,'apocalypse'],
 ['q.vanity','Vanity of vanities, saith the Preacher, vanity of vanities; all is vanity.','King James Bible','Ecclesiastes 1:2',1611,'mystic'],
 ['q.movingfinger','The Moving Finger writes; and, having writ, Moves on: nor all your Piety nor Wit Shall lure it back to cancel half a Line, Nor all your Tears wash out a Word of it.','Omar Khayyam','Rubaiyat, tr. Edward FitzGerald',1859,'mystic'],
 ['q.reign','Better to reign in Hell than serve in Heaven.','Milton','Paradise Lost I',1667,'threat'],
 ['q.ownplace','The mind is its own place, and in itself Can make a Heaven of Hell, a Hell of Heaven.','Milton','Paradise Lost I',1667,'philosophy'],
 ['q.alllost','What though the field be lost? All is not lost; the unconquerable Will, And study of revenge, immortal hate, And courage never to submit or yield.','Milton','Paradise Lost I',1667,'rally'],
 ['q.cometburn','And like a comet burned, That fires the length of Ophiuchus huge In th\' arctic sky, and from his horrid hair Shakes pestilence and war.','Milton','Paradise Lost II',1667,'apocalypse'],
 ['q.silence','The eternal silence of these infinite spaces frightens me.','Pascal','Pensées 206, tr. W. F. Trotter',1670,'mystic'],
 ['q.reed','Man is but a reed, the most feeble thing in nature; but he is a thinking reed.','Pascal','Pensées 347, tr. W. F. Trotter',1670,'philosophy'],
 ['q.solitude','To ravage, to slaughter, to usurp under false titles, they call empire; and where they make a desert, they call it peace.','Tacitus','Agricola 30 (Calgacus), the Oxford translation revised',98,'threat'],
 ['q.vaevictis','Woe to the vanquished!','Livy','History of Rome 5.48 (Brennus)',-390,'laconic'],
 ['q.die','The die is now cast.','Suetonius','Life of Julius Caesar 32, tr. Thomson, rev. Forester',-49,'laconic'],
 ['q.veni','I came, I saw, I conquered.','Suetonius','Life of Julius Caesar 37, tr. Thomson, rev. Forester',-47,'laconic'],
 ['q.carthage','Also, Carthage, methinks, ought utterly to be destroyed.','Cato the Elder','Plutarch, Life of Cato 27, Dryden tr. rev. Clough',-150,'laconic'],
 ['q.troy','The day shall come in which our sacred Troy And Priam, and the people over whom Spear-bearing Priam rules, shall perish all.','Scipio Aemilianus at Carthage','Appian, Punic Wars 132, tr. Horace White, after Homer',-146,'lament'],
 ['q.molonlabe','Come and take them.','Leonidas','Plutarch, Sayings of Spartans',-480,'laconic'],
 ['q.if','If.','The Spartans to Philip of Macedon','Plutarch, On Talkativeness',-346,'laconic'],
 ['q.withit','With it, or upon it.','A Spartan mother','Plutarch, Sayings of Spartan Women',-400,'laconic'],
 ['q.warfather','War is the father of all and the king of all.','Heraclitus','Fragment 53',-500,'philosophy'],
 ['q.maldon','Mind must be the harder, heart the keener, courage the greater, as our strength grows less.','The Battle of Maldon','lines 312-313, Old English, tr. for Cold Return',991,'rally'],
 ['q.arbroath','It is not for glory, nor riches, nor honours that we fight, but for freedom alone, which no good man gives up but with his life.','Declaration of Arbroath','1320, Latin, tr. for Cold Return',1320,'rally'],
 ['q.herestand','I neither can nor will retract anything; for it can not be right for a Christian to speak against his conscience. I stand here and can say no more. God help me. Amen.','Martin Luther','Diet of Worms, in d\'Aubigné, History of the Reformation, tr. H. White',1521,'rally'],
 ['q.tilbury','I know I have the body but of a weak and feeble woman; but I have the heart and stomach of a king, and of a king of England too.','Elizabeth I','Speech to the troops at Tilbury',1588,'rally'],
 ['q.livefor','Rascals, would you live forever?','Frederick the Great','at Kolin',1757,'laconic'],
 ['q.audacity','Audacity, more audacity, and ever audacity!','Danton','Legislative Assembly',1792,'laconic'],
 ['q.liberty','I know not what course others may take; but as for me, give me liberty or give me death!','Patrick Henry','Virginia Convention',1775,'rally'],
 ['q.pyramids','Soldiers, from the summit of these pyramids, forty centuries look down upon you.','Napoleon Bonaparte','before the Battle of the Pyramids',1798,'rally'],
 ['q.feared','It is much safer to be feared than loved.','Machiavelli','The Prince XVII, tr. W. K. Marriott',1513,'threat'],
 ['q.brutish','And the life of man, solitary, poore, nasty, brutish, and short.','Hobbes','Leviathan XIII',1651,'philosophy'],
 ['q.deathproud','Death be not proud, though some have called thee Mighty and dreadfull, for, thou art not soe,','John Donne','Holy Sonnet X (1633 spelling)',1633,'mystic','Death be not proud, though some have called thee Mighty and dreadful, for thou art not so.'],
 ['q.belltolls','Never send to know for whom the bell tolls; it tolls for thee.','John Donne','Meditation XVII',1624,'lament'],
 ['q.eagles','But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint.','King James Bible','Isaiah 40:31',1611,'rally'],
 ['q.ant','Go to the ant, thou sluggard; consider her ways, and be wise.','King James Bible','Proverbs 6:6',1611,'philosophy'],
 ['q.locusts','The locusts have no king, yet go they forth all of them by bands.','King James Bible','Proverbs 30:27',1611,'threat'],
 ['q.eaglenest','Doth the eagle mount up at thy command, and make her nest on high?','King James Bible','Job 39:27',1611,'mystic'],
 ['q.horse','Hast thou given the horse strength? hast thou clothed his neck with thunder?','King James Bible','Job 39:19',1611,'threat'],
 ['q.smelleth','He saith among the trumpets, Ha, ha; and he smelleth the battle afar off, the thunder of the captains, and the shouting.','King James Bible','Job 39:25',1611,'threat'],
 ['q.numberstars','He telleth the number of the stars; he calleth them all by their names.','King James Bible','Psalm 147:4',1611,'mystic'],
 ['q.gates','Lift up your heads, O ye gates; and be ye lift up, ye everlasting doors; and the King of glory shall come in.','King James Bible','Psalm 24:7',1611,'apocalypse'],
 ['q.honeybees','For so work the honey-bees, Creatures that by a rule in nature teach The act of order to a peopled kingdom.','Shakespeare','Henry V 1.2',1599,'philosophy'],
 ['q.tiger','Then imitate the action of the tiger; Stiffen the sinews, summon up the blood.','Shakespeare','Henry V 3.1',1599,'rally'],
 ['q.sparrow','There\'s a special providence in the fall of a sparrow.','Shakespeare','Hamlet 5.2',1600,'mystic'],
 ['q.eaglesing','The eagle suffers little birds to sing.','Shakespeare','Titus Andronicus 4.4',1593,'threat'],
 ['q.advantage','Advantage feeds him fat while men delay.','Shakespeare','1 Henry IV 3.2',1597,'laconic'],
 ['q.longway','Long is the way And hard, that out of Hell leads up to Light.','Milton','Paradise Lost II',1667,'lament'],
 ['q.awake','Awake, arise, or be for ever fallen!','Milton','Paradise Lost I',1667,'rally'],
 ['q.nolimits','Hell hath no limits, nor is circumscrib\'d In one self place.','Marlowe','Doctor Faustus',1592,'apocalypse'],
 ['q.time','Thou seest Me as Time who kills, Time who brings all to doom, The Slayer Time, Ancient of Days, come hither to consume.','The Bhagavad Gita','XI, tr. Edwin Arnold (The Song Celestial)',-200,'mystic']
].map(([id,t,a,w,y,r,say])=>({id,t,a,w,y,r,...(say?{say}:{}),voices:ALL}))   // say: pronunciation of record when the edition's spelling would trip the voice
// Written by tools/verify_quotes.py (id -> source note). Unverified quotes are never spoken.
import {cue} from './channel.js'
import {verified} from './verified.js'
export {verified}
const hash=(seed,salt)=>{let h=Math.imul((seed^salt)>>>0,0x9e3779b1)>>>0;h=Math.imul(h^h>>>15,0x85ebca6b)>>>0;return((h^h>>>13)>>>0)/4294967296}
// The war as the speaker sees it.
export function stateOf(s,side){
 const me=s.civs[side],them=s.civs[1-side],r=me.hp/me.max-them.hp/them.max
 if(s.hits===0)return 'first'
 if(me.hp<me.max*.3)return 'desperate'
 if(them.hp<them.max*.3)return 'dominant'
 if(s.polar&&hash(s.seed,s.launches)<.5)return 'polar'
 if(s.turn>=12&&hash(s.seed,s.launches*7)<.4)return 'longwar'
 return r>.12?'ahead':r<-.12?'behind':'even'
}
const pick=(arr,seed,salt)=>arr[Math.floor(hash(seed,salt)*arr.length)%arr.length]
const ids=prefix=>Object.keys(lines).filter(k=>k.startsWith(prefix))
function quote(seed,salt,registers,taken){
 const pool=quotes.filter(q=>verified[q.id]&&registers.includes(q.r)&&!taken.includes(q.id))
 return pool.length?pick(pool,seed,salt):null
}
// compose(state, flight) -> {voice, side, beats:[{id, text, cite, shot}]}. Pure; reads only the state.
// Thematic quotations a body plan or the war between stars reaches for first (v0.55).
const THEME={avian:['q.eagles','q.eaglenest','q.eaglesing','q.sparrow'],insect:['q.ant','q.locusts','q.honeybees'],beast:['q.horse','q.smelleth','q.tiger'],ftl:['q.numberstars','q.gates','q.nolimits','q.longway']}
const recent=(s,t,k=3)=>Number.isFinite(t)&&s.t-t<=s.step*k
// compose(state, flight) -> {voice, side, state, beats:[{id, text, cite, shot, plan}]}. Pure; reads only the state.
// v0.55: the host beat names what actually happened (a station just raised, a sun won or lost, the last strike given
// or taken, their shields, their missiles on our mines); a stratagem riding the comet gets its own beat after the
// payload, a known weakness or resistance is called out, the doctrine of the body plan speaks in place of the
// Cold War line about half the time, and every beat carries its prosody plan for the cutscene.
// compose(state, flight, pattern) -> {voice, side, state, pattern, beats:[{id, text, cite, shot, plan}]}. Pure; reads only the state.
// v0.55: the host beat names what actually happened (a station just raised, a sun won or lost, the last strike given
// or taken, their shields, their missiles on our mines); a stratagem riding the comet gets its own beat after the
// payload, a known weakness or resistance is called out, the doctrine of the body plan speaks in place of the
// Cold War line about half the time, and every beat carries its prosody plan for the cutscene.
// v0.56: nine ways to compose the address (live/src/looks.js gives each of the 16 council styles one of them):
// full, rally, bulletin, ultimatum, oracle, elegy, sermon, laconic, tribunal. Every beat is a line or quotation
// already rendered in every voice that can speak it, so no style needs new audio.
export const PATTERNS=['full','rally','bulletin','ultimatum','oracle','elegy','sermon','laconic','tribunal']
export function compose(s,f,pattern='full'){
 const side=f.side,me=s.civs[side],them=s.civs[1-side],voice=voiceFor(me,side),n=s.launches,seed=s.seed
 const st=stateOf(s,side),taken=[],used=new Set()
 const line=(id,shot)=>lines[id]&&!used.has(id)?(used.add(id),{id,text:lines[id].t,shot}):null
 const cq=(q,shot)=>q?(taken.push(q.id),{id:q.id,text:q.t,cite:q.a+(q.w?', '+q.w:''),shot}):null
 const roll=(salt)=>hash(seed,n*43+salt)
 const has=id=>!!lines[id]
 const hail=line(pick(ids(hailPrefix(me,side)),seed,n*31+1),'leader')
 const seren=Number.isFinite(s.serendipity)?s.serendipity:.5
 const eraKey=seren<.15?'era.stone.':seren<.40?'era.atomic.':seren<.65?'era.ion.':'era.warp.'
 const li=s.lastImpact,lb=me.lastBase,lf=s.lastFtl
 const host=[
  [me.exile, ()=>pick(ids('ev.exile.'),seed,n*43+40)],
  [s.lastRetake&&s.lastRetake.side===side&&recent(s,s.lastRetake.t,3), ()=>'ev.retake.0'],
  [s.lastRegroup&&s.lastRegroup.side===side&&recent(s,s.lastRegroup.t,2)&&roll(41)<.7, ()=>'ev.regroup.0'],
  [me.ftl&&them.ftl&&roll(21)<.6, ()=>pick(ids('ftl.both.'),seed,n*43+22)],
  [lf&&recent(s,lf.t)&&lf.by===side&&roll(23)<.7, ()=>lf.kind==='siege'?'ftl.siege.0':'ftl.claim.0'],
  [lf&&recent(s,lf.t)&&lf.by!==side&&lf.from===side&&roll(24)<.7, ()=>'ftl.lost.0'],
  [s.lastBoom&&s.lastBoom.side===side&&recent(s,s.lastBoom.t,2)&&roll(42)<.6, ()=>'ev.boom.0'],
  // v0.59: a comet seized from a near miss is being thrown back
  [f.reversal&&has('nm.rev.0'), ()=>pick(['nm.rev.0','nm.rev.1'],seed,n*43+47)],
  // v0.58: a stray comet that struck one side lately, or a young system where the cloud still falls
  [s.lastStray?.res&&recent(s,s.lastStray.t,2)&&s.lastStray.res.side===1-side&&roll(44)<.7, ()=>'ev.stray.them.0'],
  [s.lastStray?.res&&recent(s,s.lastStray.t,2)&&s.lastStray.res.side===side&&roll(45)<.7, ()=>'ev.stray.us.0'],
  [s.fluxCause==='young'&&roll(46)<.25, ()=>'ev.stray.young.0'],
  [(me.phage||0)>0&&roll(3)<.6, ()=>pick(ids('ev.phage.'),seed,n*43+4)],
  [lb&&recent(s,lb.t,2)&&has('sb.'+lb.type+'.0')&&roll(25)<.7, ()=>'sb.'+lb.type+'.0'],
  [s.ftlUnlocked&&roll(6)<.4, ()=>pick(ids('ev.ftl.'),seed,n*43+8)],
  [s.lastDeflect&&s.lastDeflect.by!==side&&recent(s,s.lastDeflect.t)&&roll(5)<.55, ()=>'ev.deflected.0'],
  [s.lastBattleReport&&roll(7)<.45, ()=>s.lastBattleReport.winner===side?'ev.battlewin.0':'ev.battleloss.0'],
  [li&&recent(s,li.t,2)&&li.side===side&&li.kind==='missile'&&/mines/.test(li.target||'')&&roll(26)<.7, ()=>'ev.missile.0'],
  [li&&recent(s,li.t,2)&&li.side===side&&li.hit>=14&&roll(27)<.6, ()=>'ev.hurt.0'],
  [li&&recent(s,li.t,2)&&li.side!==side&&li.hit>=14&&roll(28)<.6, ()=>'ev.hit.0'],
  [(them.bases?.length||0)>=2&&roll(29)<.4, ()=>'ev.base.0'],
  [them.shield>=2&&f.type!==3&&roll(30)<.35, ()=>'ev.shield.0'],
  [f.intercept&&roll(9)<.42, ()=>pick(ids('ev.intercept.'),seed,n*43+11)],
  [(me.colonies||0)>0&&roll(13)<.35, ()=>roll(31)<.5?'ev.colonies.0':pick(ids('mo.'),seed,n*43+32)],
  [roll(15)<.45, ()=>pick(ids(eraKey),seed,n*43+17)],
 ]
 const hostLines=host.filter(([c])=>c).map(([,g])=>g())
 const hostA=line(hostLines[0]||pick(ids('st.'+st+'.'),seed,n*31+2),'host')
 const hostB=()=>line(hostLines.find(id=>!used.has(id))||pick(ids('st.'+st+'.'),seed,n*31+12),'host')
 const regA=st==='ahead'||st==='dominant'?['threat','laconic']:st==='behind'||st==='desperate'?['rally','lament']:st==='polar'?['apocalypse','mystic']:['rally','threat','laconic']
 const theme=THEME[voice]||(me.ftl&&them.ftl?THEME.ftl:null)
 const tq=theme&&roll(33)<.55?quotes.filter(q=>theme.includes(q.id)&&verified[q.id]&&!taken.includes(q.id)):[]
 const qA=()=>cq(tq.length?pick(tq,seed,n*31+34):quote(seed,n*31+3,regA,taken),'leader')
 const qR=(regs,salt,shot='physics')=>cq(quote(seed,n*31+salt,regs,taken),shot)
 const payload=()=>line(pick(ids('p.'+f.type+'.'),seed,n*31+4),'crew')
 const trick=()=>f.strat&&has('sg.'+f.strat+'.0')?line('sg.'+f.strat+'.0','crew'):(side?(s.civs[1].scans>=2):(s.scanUntil>s.t||me.scans>=3))?(f.type===them.weak?line('ev.weak.0','crew'):f.type===them.resist?line('ev.resist.0','crew'):null):null
 const calls=(short)=>(short?['k.4','k.5','k.6','k.7']:['k.0','k.1','k.3','k.4','k.5','k.6','k.7']).map(k=>({id:k,text:lines[k].t,shot:'crew',voice:'crew',callout:true}))
 const cls=()=>line('c.'+byId(f.cls).id,'physics')
 const doc=me.doctrine&&ids('cl.'+me.doctrine+'.')
 const docLine=()=>doc&&doc.length&&(me.doctrine!=='calculus'||voice==='machine')?line(pick(doc,seed,n*31+36),'leader'):null
 const cold=(salt)=>line(pick(ids('b.').filter(x=>!used.has(x)),seed,n*31+salt),'leader')
 const coldOrDoc=()=>(doc&&doc.length&&roll(35)<.5&&docLine())||cold(6)
 const cry=()=>line(pick(ids(side?'x1.':'x0.'),seed,n*31+8),'launch')
 const P={
  full:()=>[hail,hostA,qA(),payload(),trick(),...calls(),cls(),coldOrDoc(),qR(['mystic','apocalypse','philosophy'],7),cry()],
  rally:()=>[hail,hostA,qR(['rally'],3,'leader'),docLine()||cold(6),payload(),trick(),...calls(),qR(['rally','threat'],7,'host'),cry()],
  bulletin:()=>[hail,hostA,hostB(),payload(),trick(),...calls(),cls(),cry()],
  ultimatum:()=>[hail,cold(6),cold(16),qR(['threat','laconic'],3,'leader'),payload(),...calls(true),cold(26),cry()],
  oracle:()=>[hail,qR(['apocalypse'],3,'leader'),cls(),qR(['mystic'],7,'physics'),...calls(true),cry()],
  elegy:()=>[hail,line(pick(ids('st.'+(st==='desperate'||st==='behind'?st:'behind')+'.'),seed,n*31+2),'host'),qR(['lament'],3,'leader'),qR(['mystic','lament'],7,'host'),payload(),...calls(true),cry()],
  sermon:()=>[hail,qR(['mystic'],3,'leader'),qR(['apocalypse'],7,'physics'),cls(),qR(['philosophy','mystic'],11,'leader'),...calls(true),cry()],
  laconic:()=>[hail,qR(['laconic','threat'],3,'leader'),...calls(true),cry()],
  tribunal:()=>[hail,hostA,hostB(),qR(['threat'],3,'leader'),payload(),...calls(),cold(6),cry()],
 }
 const beats=(P[pattern]||P.full)().filter(Boolean)
 // An archival voice answers the speaker's actual tactical predicament.
 const reading=cue(s,side)
 const slot=beats.findIndex(b=>b.callout||b.shot==='crew')
 if(pattern==='bulletin'||hash(seed,n*311+side+1)<.76||s.launches===1)
  beats.splice(Math.max(1,slot),0,{id:reading.id,text:reading.t.replaceAll(' / ',' '),voice:'archive',cite:reading.a+' • '+reading.w,shot:'leader',register:reading.tag==='loss'?'lament':'line'})
 // part-machine leaders glitch between flesh and carrier on the shared beats (v0.53)
 if(me.cyborg)beats.forEach((b,i)=>{if(!b.voice&&i%2&&(lines[b.id]?.voices||ALL).includes('machine'))b.voice='machine'})
 for(const b of beats){const q=quotes.find(x=>x.id===b.id);b.plan=plan(b.text,registerFor(b.id,b.register||q?.r))}
 return {voice,side,state:st,pattern,beats}
}
export {timeline,intensity}
// Everything the voice bank must hold: [{id, text, voices}]
export function bank(){
 return [
   ...Object.entries(lines).map(([id,l])=>({id,text:l.t,voices:l.voices,register:registerFor(id)})),
   ...quotes.map(q=>({id:q.id,text:q.say||q.t,voices:q.voices,register:q.r})),
   ...ALL_BATTLE_QUOTES.map(q=>({id:q.id,text:q.text,voices:ALL,register:'rally'}))
 ]
}
export function selfCheck(){
 const b=bank(),seen=new Set(b.map(x=>x.id))
 return seen.size===b.length&&b.every(x=>x.text&&x.voices.length)&&quotes.every(q=>q.a&&q.w)
}
