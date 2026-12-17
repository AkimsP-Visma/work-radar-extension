# dashboard design

## How it works
The meetings are a third block of the dashboard page, next to the GitHub and Jira columns. The page reads them from the stored snapshot like the other sections and passes them to one meetings component, which draws either the strip or the column. A shared clock that ticks once a minute drives the time state and the "in 12m" notes, so they move without a new snapshot.

## Decisions
- **A strip on normal monitors, a column on very wide ones.** Three 560 px columns fit on a 1920 px monitor only just, and on a laptop the third one would fall below the others, where a meeting that starts soon is hard to see. Few meetings and a time that matters suit a row at the top. On a 3440 px ultrawide monitor there is room for a column, and a vertical list reads more easily there.
- **The 2400 px switch is a media query.** It is well above a 1920 px monitor and well below a 3440 px ultrawide one, and like the two-column grid it needs no script that measures the window.
- **The strip opens at the first meeting that has not ended, once.** The page scrolls the strip when it first draws the cards. A later snapshot does not scroll it again, so a refresh every 2 minutes does not take the strip away from where the user moved it.
- **Time state is the accent color, response is the fill.** The two are independent, so they use different visual channels: color for past, running and coming, and fill pattern for the response, the same patterns Google Calendar uses. A declined card has a dashed outline and a struck-through title, so it does not look like a grey ended card.
- **Join opens a new browser window.** Meet is used next to the dashboard, not instead of it, so a new window keeps the dashboard tab where it is.
- **Answer buttons sit on the card only while unanswered.** An unanswered invitation needs an action; an answered one does not, so its buttons stay in the overlay and the strip stays compact.
- **The card asks the background worker to answer, then asks for a refresh.** Like a Jira status change, the dashboard never edits the snapshot itself, so a card shows the new response only after Google confirmed it.
- **The description is turned into text before it is shown.** Google stores descriptions as HTML. The page parses it without running it, keeps the text and line breaks, and turns web addresses into links, so the platform rule on external text holds.

## Constraints and limitations
- Meeting times are shown in the computer's time zone.
