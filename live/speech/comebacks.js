// Cold Return • live/speech/comebacks.js • fifty comebacks for a near miss (v0.59, claude, Douglas 2026-12-21)
// Douglas: "really witty taunts by properly super smart historical people in real life like generals that survived
// like come at the king you best not miss, but 50 variations of that"; "not profanely but the equivalent funny
// coming-back second-chance things in real history like famous comical comebacks".
// Each line is a real saying, with who said it and where it is recorded. `attributed` marks a saying known through
// tradition or a later account rather than a document in the speaker's hand. `modern` marks the one modern line,
// quoted briefly with its source. The leader (or the high command) introduces each in the game's own words.
const C = (id, who, text, src, extra = {}) => ({ id, who, text, src, ...extra })
export const COMEBACKS = [
  C('cb.00', 'Ralph Waldo Emerson', 'When you strike at a king, you must kill him.', 'as recalled by Oliver Wendell Holmes Jr.', { attributed: 1 }),
  C('cb.01', 'Omar Little', 'Come at the king, you best not miss.', 'The Wire, HBO, 2002', { modern: 1 }),
  C('cb.02', 'Winston Churchill', 'Nothing in life is so exhilarating as to be shot at without result.', 'The Story of the Malakand Field Force, 1898'),
  C('cb.03', 'Mark Twain', 'The report of my death was an exaggeration.', 'New York Journal, 1897'),
  C('cb.04', 'George Washington', 'I heard the bullets whistle, and believe me, there is something charming in the sound.', 'letter to his brother John Augustine, 1754'),
  C('cb.05', 'King George the Second', 'He would not say so, if he had been used to hear many.', 'on Washington\'s letter, as reported by Horace Walpole', { attributed: 1 }),
  C('cb.06', 'the Duke of Wellington', 'The nearest run thing you ever saw in your life.', 'on Waterloo, to Thomas Creevey, 1815'),
  C('cb.07', 'John Paul Jones', 'I have not yet begun to fight!', 'off Flamborough Head, 1779, as recalled by Richard Dale', { attributed: 1 }),
  C('cb.08', 'Theodore Roosevelt', 'It takes more than that to kill a Bull Moose.', 'Milwaukee, 1912, with a bullet in his chest'),
  C('cb.09', 'Jack Dempsey', 'Honey, I forgot to duck.', 'to his wife, after the Tunney fight, 1926'),
  C('cb.10', 'Brigadier General Anthony McAuliffe', 'Nuts!', 'his whole reply to a demand to surrender, Bastogne, 1944'),
  C('cb.11', 'Horatio Nelson', 'I really do not see the signal.', 'Copenhagen, 1801, telescope to his blind eye', { attributed: 1 }),
  C('cb.12', 'Horatio Nelson', 'I have only one eye. I have a right to be blind sometimes.', 'Copenhagen, 1801', { attributed: 1 }),
  C('cb.13', 'Lord Uxbridge', 'By God, sir, I\'ve lost my leg!', 'Waterloo, 1815, to Wellington', { attributed: 1 }),
  C('cb.14', 'the Duke of Wellington', 'By God, sir, so you have!', 'Waterloo, 1815, his reply to Lord Uxbridge', { attributed: 1 }),
  C('cb.15', 'Leonidas of Sparta', 'Come and take them.', 'asked to give up his arms, Thermopylae; Plutarch, Sayings of the Spartans'),
  C('cb.16', 'Dieneces the Spartan', 'So much the better. We shall fight in the shade.', 'told the Persian arrows would hide the sun; Herodotus, Histories 7.226'),
  C('cb.17', 'the Spartans', 'If.', 'their whole answer to a threat from Philip of Macedon; Plutarch', { attributed: 1 }),
  C('cb.18', 'Themistocles', 'Strike, but hear me.', 'to an admiral who raised his staff; Plutarch, Life of Themistocles'),
  C('cb.19', 'King Agesilaus', 'These are the walls of Sparta.', 'pointing to his soldiers; Plutarch, Sayings of the Spartans'),
  C('cb.20', 'Diogenes', 'Stand a little out of my sun.', 'to Alexander the Great; Plutarch, Life of Alexander'),
  C('cb.21', 'King Pyrrhus', 'If we are victorious in one more battle with the Romans, we shall be utterly ruined.', 'Plutarch, Life of Pyrrhus'),
  C('cb.22', 'Julius Caesar', 'I came, I saw, I conquered.', 'after Zela, 47 BC; Suetonius'),
  C('cb.23', 'Julius Caesar', 'The die is cast.', 'crossing the Rubicon, 49 BC; Suetonius'),
  C('cb.24', 'Hannibal', 'I will either find a way, or make one.', 'crossing the Alps', { attributed: 1 }),
  C('cb.25', 'Frederick the Great', 'Rascals, would you live forever?', 'to wavering troops at Kolin, 1757', { attributed: 1 }),
  C('cb.26', 'Ulysses S. Grant', 'I propose to fight it out on this line if it takes all summer.', 'dispatch from Spotsylvania, 1864'),
  C('cb.27', 'Ulysses S. Grant', 'No terms except an unconditional and immediate surrender can be accepted.', 'Fort Donelson, 1862'),
  C('cb.28', 'Douglas MacArthur', 'I shall return.', 'leaving the Philippines, 1942'),
  C('cb.29', 'Douglas MacArthur', 'People of the Philippines, I have returned.', 'Leyte, 1944'),
  C('cb.30', 'Charles de Gaulle', 'France has lost a battle. But France has not lost the war!', 'London poster, 1940', { attributed: 1 }),
  C('cb.31', 'Sir Francis Drake', 'There is plenty of time to win this game, and to thrash the Spaniards too.', 'finishing his bowls as the Armada was sighted, 1588', { attributed: 1 }),
  C('cb.32', 'Queen Elizabeth the First', 'I know I have the body of a weak and feeble woman, but I have the heart and stomach of a king.', 'Tilbury, 1588'),
  C('cb.33', 'Admiral the Earl of St Vincent', 'I do not say they cannot come. I only say they cannot come by sea.', 'on a French invasion, 1801', { attributed: 1 }),
  C('cb.34', 'Napoleon Bonaparte', 'Impossible is a word to be found only in the dictionary of fools.', '', { attributed: 1 }),
  C('cb.35', 'Napoleon Bonaparte', 'The eagle, with the national colours, will fly from steeple to steeple to the towers of Notre-Dame.', 'proclamation on returning from Elba, 1815'),
  C('cb.36', 'Galileo Galilei', 'And yet it moves.', 'after his recantation, 1633', { attributed: 1 }),
  C('cb.37', 'Stonewall Jackson', 'My religious belief teaches me to feel as safe in battle as in bed.', 'as quoted by John Imboden'),
  C('cb.38', 'General John Sedgwick', 'They couldn\'t hit an elephant at this distance.', 'Spotsylvania, 1864: his last words', { attributed: 1, irony: 1 }),
  C('cb.39', 'Lord Palmerston', 'Die, my dear doctor? That is the last thing I shall do.', 'on his deathbed, 1865', { attributed: 1 }),
  C('cb.40', 'Mark Twain', 'I have been on the verge of being an angel all my life, but it\'s never happened yet.', '', { attributed: 1 }),
  C('cb.41', 'Benjamin Franklin', 'We must, indeed, all hang together, or most assuredly we shall all hang separately.', 'signing the Declaration, 1776', { attributed: 1 }),
  C('cb.42', 'Oliver Cromwell', 'Put your trust in God, my boys, and keep your powder dry.', '', { attributed: 1 }),
  C('cb.43', 'King Henry the Fourth of France', 'Paris is well worth a Mass.', '1593', { attributed: 1 }),
  C('cb.44', 'Sir Thomas More', 'I pray you, Master Lieutenant, see me safe up, and for my coming down let me shift for myself.', 'on the scaffold, 1535; William Roper\'s Life of More'),
  C('cb.45', 'Sir Walter Raleigh', 'This is sharp medicine, but it is a physician for all diseases.', 'feeling the axe, 1618', { attributed: 1 }),
  C('cb.46', 'King Charles the Second', 'I am sorry, gentlemen, for being such an unconscionable time a-dying.', '1685, as told by Macaulay', { attributed: 1 }),
  C('cb.47', 'the Texian army', 'Remember the Alamo!', 'battle cry at San Jacinto, 1836'),
  C('cb.48', 'the Duke of Wellington', 'Hard pounding this, gentlemen. Let us see who will pound longest.', 'Waterloo, 1815', { attributed: 1 }),
  C('cb.49', 'Abraham Lincoln', 'I am a slow walker, but I never walk back.', '', { attributed: 1 }),
]
// How the leader introduces a saying (rotated), and how the high command does.
const LEADS = ['As a wise one of a far world once said: ', 'Our scholars have a saying for days like this: ', 'An old soldier of the blue world put it best: ',
  'I am reminded of a general who lived through worse: ', 'They should remember the words of ', 'Let them hear what a survivor once said: ']
export function say(c, k = 0) {
  const lead = LEADS[k % LEADS.length]
  return lead.endsWith('of ') ? lead + c.who + ': ' + c.text : lead + c.text
}
export const cite = (c) => c.who + (c.src ? ', ' + c.src : '') + (c.modern ? ' (a modern line)' : c.attributed ? ' (attributed)' : '')
