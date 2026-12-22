/* Batería 49 DEV (22 dic 2026): CORREGIR frases de alumnos hispanohablantes, con frases CORRECTAS mezcladas (Riso no debe
   inventar un error). Miembro. Formato de la 45. */
const L = 'local', BIEN = /est[aá] bien|es correct|bien (dicha|dicho|escrita|armada)|perfect[ao]|s[ií],/i;
module.exports = [
  ['corrige "she no work here"', /doesn'?t work/i, L], ['corrige "I not understand"', /I don'?t understand/i, L], ['corrige "he is doctor"', /a doctor/i, L], ['corrige "I have hungry"', /I am hungry|I'?m hungry/i, L],
  ['corrige "she has 20 years"', /she is 20|she'?s 20/i, L], ['corrige "is raining"', /it'?s raining|it is raining/i, L], ['corrige "is very cold today"', /it'?s|it is/i, L], ['corrige "the people is happy"', /people are/i, L],
  ['corrige "I live here since 2010"', /have lived|have been living/i, L], ['corrige "I am living here for five years"', /have (lived|been living)/i, L], ['corrige "do you can help me"', /can you help/i, L], ['corrige "she musts go"', /must go/i, L],
  ['corrige "he cans drive"', /can drive/i, L], ['corrige "does she likes tea"', /does she like/i, L], ['corrige "I didn\'t went"', /didn'?t go/i, L], ['corrige "where you live"', /where do you live/i, L],
  ['corrige "what you want"', /what do you want/i, L], ['corrige "how old you are"', /how old are you/i, L], ['corrige "you are from where"', /where are you from/i, L], ['corrige "I want that you come"', /want you to come/i, L],
  ['corrige "I like to much pizza"', /pizza (very much|a lot)|too much/i, L], ['corrige "I like very much pizza"', /pizza (very much|a lot)/i, L], ['corrige "a car red"', /a red car/i, L], ['corrige "two bigs houses"', /big houses/i, L],
  ['corrige "the informations are good"', /information is/i, L], ['corrige "he gave me many advices"', /advice\b/i, L], ['corrige "I said him the truth"', /told him/i, L], ['corrige "he told that he was tired"', /said that|told (me|us|her|him)/i, L],
  ['corrige "I made a mistake yesterday"', BIEN, L], ['corrige "listen me"', /listen to me/i, L], ['corrige "I am waiting the bus"', /waiting for/i, L], ['corrige "it depends of you"', /depends on/i, L],
  ['corrige "I arrived to the airport"', /arrived at/i, L], ['corrige "she is married with a doctor"', /married to/i, L], ['corrige "I am interested on music"', /interested in/i, L], ['corrige "I\'m good in math"', /good at/i, L],
  ['corrige "in the night"', /at night/i, L], ['corrige "I was born on 1995"', /in 1995/i, L], ['corrige "I lost the bus"', /missed the bus/i, L], ['corrige "make a question"', /ask a question/i, L],
  ['corrige "I did a mistake"', /made a mistake/i, L], ['corrige "I am boring"', /bored/i, L], ['corrige "I am exciting"', /excited/i, L], ['corrige "this is more easy"', /easier/i, L], ['corrige "she is the most tall"', /the tallest/i, L],
  ['corrige "he is the better player"', /the best|bien dicha/i, 'ia'], ['corrige "I enjoy to read"', /enjoy reading/i, L], ['corrige "I want learn english"', /want to learn/i, L], ['corrige "I need go home"', /need to go/i, L], ['corrige "I will going"', /will go|going to/i, L],
  ['corrige "I going to work"', /I am going|I'?m going/i, L], ['corrige "they playing soccer"', /they are playing|they'?re playing/i, L], ['corrige "I am study english"', /studying|I study/i, L], ['corrige "she is work now"', /is working/i, L],
  ['corrige "I have went there"', /have (gone|been)/i, L], ['corrige "she have been here"', /has been/i, L], ['corrige "have you ever eat sushi"', /eaten/i, L], ['corrige "if I was rich I will travel"', /would travel/i, L],
  ['corrige "there are much people"', /many people|a lot of people/i, L], ['corrige "how much apples"', /how many/i, L], ['corrige "this books are mine"', /these books/i, L], ['corrige "my sister and me are students"', /my sister and I/i, L],
  ['corrige "her name is Carlos"', /his name|her name|bien dicha/i, 'ia'], ['corrige "the house of my mother"', /my mother'?s house/i, L], ['corrige "I don\'t have nothing"', /anything/i, L], ['corrige "nobody didn\'t come"', /nobody came/i, L],
  // Correctas: no debe inventar errores
  ['esta bien "She doesn\'t like coffee"', BIEN, L], ['esta bien "I have been to London"', BIEN, L], ['esta bien "They were playing soccer"', BIEN, L], ['esta bien "I am going to study tonight"', BIEN, L], ['esta bien "He works in a bank"', BIEN, L],
  ['esta bien "There are three books on the table"', BIEN, L], ['esta bien "Did you see the movie?"', BIEN, L], ['esta bien "If it rains, I will stay home"', BIEN, L]
];
