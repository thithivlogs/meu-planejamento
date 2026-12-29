"""Copo de chopp com fundo transparente, para as artes dos cartazes."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from base import *
saida, q = sys.argv[1], int(sys.argv[2])
limpar()
luz((-3, -3, 4), (0, 0, .8), (2, 3), 260, '#fff4e0'); luz((3, 1, 2.4), (0, 0, .9), (.8, 3), 260); luz((-2.6, 2.4, 1.6), (0, 0, .8), (.8, 2.6), 200); luz((.4, 3.4, 1.2), (0, 0, .8), (2.4, 2.4), 260, '#ffe2a8')
p = chopp(1.5); gotas(p[0], 420, zmin=.12, zmax=1.42, dentro=lambda c, n: n.x * c.x + n.y * c.y > 0)
camera((0, 0, .8), 6.2, 1.25, lente=85, fstop=22); render(saida, 900, 1200, q, True)
