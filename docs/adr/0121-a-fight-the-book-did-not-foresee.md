# ADR 0121: a fight the book did not foresee

- Status: proposed by the session under the owner's request of 2026-12-24 («Функционала хватает, чтобы продукт
  считался логически завершенным?»); his to overrule.
- Date: 2026-12-24

## Context

Every fight of a book is written: its field, its creatures, its place in an evening. A table does what it likes. Until now
a master whose heroes started a brawl could only lay another evening's fight, with that fight's creatures and
their number, or play without the TV.

## Decision

1. «Бой» gains «Бой не по книге»: a field of the book, its creatures by kind with how many of each (eight at most),
   and one of three strengths. The numbers are counted for the heroes at the table by the same count the book's
   own fights went through (ADR 0104): a skirmish costs about a seventh of the party's hit points, an ordinary fight a third,
   a hard one half.
2. It is an `Encounter` like any other: initiative, the board on the TV, the phones, the summary, the chronicle and the
   wounds carried to the next fight work without a line of their own.
3. What it is made of is kept on the master's device (`ownfights:<table>`, in the group's file too). Its key names its
   field (`own-<n>~<field>`): a TV or a phone, which knows only the pack, draws the right board from the key.
4. Put away after its summary, it is gone: it was made for once.

## What it does not do

The creatures are the book's, with its pictures: no editor of creatures, no picture from a file. A person of the story
can still join any fight («Добавить бойца»), without numbers.
