import os
import random
from dataclasses import dataclass

QUOTES_FILE = "./quotes.txt" # quote file
quotes = [] # stores all quotes

# a quote
@dataclass
class Quote:
    quote: str = ""
    by: str = ""

# Loads quotes from a file
def loadQuotes():
    with open(QUOTES_FILE) as file:
        lines = file.readlines()
        lines = [x.strip() for x in lines] 
        for line in lines:
            quote, by = line.split("-")
            quotes.append(Quote(quote, by))

# The quote service, hosted by the Graftcode Gateway (gg) instead of Flask
class QuoteService:
    # Gets a random quote 
    @staticmethod
    def quote() -> Quote:
        q = random.choice(quotes) # selects a random quote from file
        return Quote(q.quote, q.by) # return a quote

os.chdir(os.path.dirname(os.path.abspath(__file__))) # quotes.txt is next to this file
loadQuotes() # load quotes 

if __name__ == '__main__':
    # run application: gg serves QuoteService on ws://0.0.0.0:5000/ws
    os.execvp('gg', ['gg', '--runtime', 'python', '--modules', './main.py', '--types', 'main.QuoteService,main.Quote',
                     '--port', '5000', '--httpPort', os.environ.get('HTTP_PORT', '5010')])
