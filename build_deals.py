#!/usr/bin/env python3
"""Build deals.csv and deals.json (v3 schema) next to this script.

The starting point is the previous 17-column release, which is stored inside this
script (PREVIOUS_RELEASE_B64, zlib compressed and base64 encoded) so the build needs
no other input file. This script adds row_type, splits the value into total_value_usd,
annual_value_usd and value_as_stated, adds source_type, and fills archive_url from
archive_urls.json (written by fetch_archives.py; optional).

    python3 build_deals.py
"""
import base64, csv, hashlib, io, json, pathlib, zlib

HERE = pathlib.Path(__file__).resolve().parent

# The previous 17-column release (81 rows), frozen as the build input.
# sha256 of the decoded CSV: 289f8081deb851014169cbf830e7ab055338ee06c3cbfa21abec5c10e835b292
PREVIOUS_RELEASE_B64 = (
    "eNrtfdly4zi24PtE3H9AOOqW5bikJWpXOWIibOdabTs96VxuzUsGRMISyxSpJEgrVb/Tf9JfNuccLFwkWbJlV3X3nY7ubFkCQeDs"
    "Gw4CwaNvYeCMUx4H3+Y8zWKROj7PxCRJl848TeYizZbfsuVcOJHgk1x8S9Jv5nsnE3yGX/BsGolMSGcecV/MRJzht2k4mWbSuYuT"
    "RfztnkfwcC4DR30acxlKJ8AFBHnKszCJHZnBCr4tBU8dAeuhD/BdlktHJnnqi28xnwnzOU8jJ+Iy+3Yv0vA2FIETJ7CG//hfX9+4"
    "rZbn8CAMuHRO57AvEbGf2ZskyRY45wXthH2Ow9sknTmf4zSERcEEp1HE7F/Mj/KxZI0bwWUSs86R8+H2NvRDHpknYc5rkeInHvuC"
    "mTddKzieMA7T0STwiiCUfpRIeEn582UeZaFLG2232n3n09kr59TPwntRrIo1FOQZzA1LEUfONMvm8pdmc7FYHOdm2DFA9E5kY3hp"
    "MxYL2VT7d3kcJzksT7oz+zJXo1pOw7m7CLOpa6dxh8POLLzti1EUTmlRrtd22y3n4FRPFLAbMWftjsPw1xMWiHGeSQYg8gExGeMZ"
    "y6aCETJZckt/wMgBkwTIY3aT+74QAUwEoBApO01n8KDDFlOACUwSZyn3MxbxucTd38yTNAv95OiYvQJyYUQ/DHDN5vk4Cv3jA43y"
    "NuJv6bwJY0AHoulGpPch7FwjfBEG4gnIPuPxXRhPCrTeAhgC/IbYhs3N978DQMUS/s78qfkWBqdEB8gqu9JB91npoECt9JMU6IAQ"
    "Dj8v3VsDKheQ5KrpJXybygzoJnDNTg29uIt4kafe0Ev7dz82EMevecS8ERFHl3FJ6FczH0pGUzOEmgWinnobcjvO2YdXv51+vPzw"
    "0TkTwPJ8IvbD61cQcykSaPHoJvRcwXpQEMFH2Fav/PfzY6lgWDlPw0wQJsZJsOTAJyl8Cewg3SAN47syHwOnTwUP3OS2gkzAcD4B"
    "ARu5iv3cvOV99+JBGLbvW5tQyGPm9QiFPURhYkCm3s3o3QXdm0XAhwnibgF754FkVUhvQ3DXOZ8K8Yf7PnNAUAcgW29i7t/tybw3"
    "PMqWaibDwA8zoeHB3gvxYE0cr5fGPkEizNy7NJr+Met4v4/EHxuQ9Ur4rN1WyNoG4x7CeDJxXge5r1TufsDN8gB0vRLoUhYScg5i"
    "Bn4osTfy2TsAJTs73w3+/b8Y/pOJm3fFbbcdLWfT8SbgXyX3rKsU4TbY94GsU4BtniWzhHa1F+xxngLglkM5fg1sGsskNcrXQ93s"
    "sU+gZNF+AoRp/MALxsAcJGVO2JRHt1k4Ewwxl0Vkxp2wm89fmDEImfgBC5LhfQi2326ysv+yshL3AwoLAKu1FmoG10DDRWi4Ghqu"
    "Nw4mi3Cx6KW8+wAvacHXX6+76AXrwb2NAAbO29fvzz8472MJ8hje9yQCOKhQgMOujS3OzpPZTKT0k31FQSFjlIBAEGiLCDTMaWqW"
    "K0tWbuJZhECxmnMQ7BkQFvz/4uBfgI8nAuxG90dHTH4Mbr187rU3IP4D2JvtUYF4wpS1VyKLJxbG90JmxERhzBYJfIJhSi+CZYt0"
    "zt6AooZnbrMa9Kp6EjgPTSXzVofJBMaHksF/ecFyUslWlNVEVJxJoHk34PDTgs+3Ed3QueR3IoU1XvL0zrmZh8Ds++pUNYmhLdYg"
    "KB3taNy+nGIN3BnuFSgCtmoJpEIVPsw+Rm8TbFq0kiRtBT7yDIQ+jycwEX4/QRjPfnjfO3lyJ/3vowcExmg33TtyLuEhUJZgkYXs"
    "UgShD8PPUQynzjt4NJv64D7uhxoz7TZT5y8yaGcIAVciBNyZWiqgBCHggqdaNlutCDfDjAcC0ooGEj60STv0Z8PhogPIC/MKot5o"
    "d8Og640Ys7an8HUCG4KFGnO3rZm/oaILyIXIvTQGAGo2vwXLXsv58OHNhxvno/AT0BTLetDhqcJ+Zb5txtZZIjOYBLZRwiTudEgb"
    "HRwd/HNo8II4VqR3ktwmFa8mBDWvUf77aDHs331f3Lb+eMgw9gY7GWee51zzOIxD51PKySs95yl4MD+DUo0iAZseR/uGEV5r20mw"
    "8jtKUQXuh1FIYEbd8CEWnwSfmd83hw6KeWebg0lXv7Eb5bv9SlZgFMoZa2SwEEH0I49OGHyH74Zlb1BZhFuN2nipdN7vdrpjP5mV"
    "8DrOwygAFxboNjZYaz7gbyrmu/rt5leH/tZqERjuAtaF4DJhPlzhViozC9+G+LZzvTh3wIi6VUr22aJG52ATIj7KgSN4FdhrHFAC"
    "AgadpzD5ZzGi5gvfpWBhIXmNxJ17vf79fBZ28tmygsCP6rVsnhDhINaM7dwIgI6jMBY6FFD81tsqQjvOjZhPk5Q7ZwLs6+We0Tua"
    "o8CBnpudgmTnDPwHxJCOVP+lgQHxIxNxsEYMSrViNy/JQqMmKzKx323ffZ/7g74c8Ac4rWP0H18FAQnNrhmglmREaXe9hqRByDo7"
    "68iuo1zO/eJ4hW68ScDUfoUxqYe8mFUvuIHmgDdk4MIBlB6nFV/EZNLxvlRksEaJ/Fhsx7IjYN/OAPI1nMQchgvXc4EEPDez+3P9"
    "YXo/Sj057Q9vq2ZRLfZqBHAd5c+GceAZeO4jjAHnybkUM6DnMWg7vq+1aycqGPwe/vh6dXZ9yiZpks9Brfm4WtgtctPuevVPwDfa"
    "sakCCrkvJe1pR7oRB9admqB87mPYzg1BTseTBOliVgChIjvy7qDtdQbxd6/fXWcUq5mUDzrcyYXxQA2BJIqFo22JqzwDgt0/jFib"
    "7Z/Le1Ehpow2jixp9aMOxMdm2ZZDg/4yWHTn/m13NNseaNoK9YHzNYwAZgrqSMhvkyR4mnlyYYJZFvhvYXvsDPa9I7S7f5k7sCAo"
    "uFGcxZ15Z9ZvRf4D0FVarrsNuEPnv2/B7gcr4xMsGUxYsPnRieZ76qT36NTGInPYZQK8KaxVScmv1/hrxsOY9JAVXW9SAd7BNE0W"
    "7HwKwBHxRBz8JWGVHwooNamUinDGJ2DVkQd+C8ai+DEHq1xgmAVEEoXDZFl4KQNmBhtEI2UGkg4zUnFyT9kHN5F/jJdJMpaLIHkg"
    "19xpGYtkHYSY1pesQVzlWcfhYcyPHJgBrNfGr9eXSTrhMf15tC59TArjRkV5kR4d0C+nztskCkSsY35feHS3BEhIhwJ/cprkEea2"
    "G+Wk8NHO+d9VHlv/NvDhcG0r2L03A44X8ZiTa0Z4ndAsLk3t2kFGx9yHSSQyFVrB59w4vBOI4yhJQa6prdDPrU6nSB4CKA/ITsiS"
    "ucpzMzD/YT3ZCQvjIJdZumTj3Aei+IUp8ApgMxukPmZvVpLBv2qwmXqSwvvjklVBfJsC16JdokGNNCpO2PnV2Tny5lybMd0jxkGA"
    "MMmXtRmOEZ65+EU9kgoUs/gidijBQI1B9U7AwDpkWKzC/JBEsN2XMo1k9U0OPJyFoMF0yFbN8EvFbfXjsU+IwSearVGz1W36SIJk"
    "00m05kDbaJgT+dhMBpiAiB7prkfn8TSbReyYXSWqQgG8hXsRsSCJIp4yMDYAQkBEBqKGI4Dv/sZDCRC9FljRgnG5cmDyUVwASImp"
    "+kNtoJSh0gE9sNSTexCuO2n59R//zTijADXWFU054GCVM1iDV5IWWs0dPR7bnvOOp/di6Zy+h/eRRgL3AwTiJ+FPH4dsckKQ5yyS"
    "IzHBDNX7YtlkfH/laRrChEc7F0StolutmjUAc3MeA/iiZFJVa1MacczDJv62CbMIqoVeDxl5rnqOdJs18mgjLg+NOfI01K4D8TEr"
    "lNwlX7K+jlQa/LSd9x9fXz0DdgqWgO3O3HwOvIFiCXMcmj2PAHXpxKUMV2UWFHl7M6gp4KoGHCsok3oI8eM4B3cNhjRlsUOUkv2m"
    "xRdSHJgjPiZ+KyISF6ysjjAFpHvtTnfUGXhep/mcmCt29GsOnrOOeh0VugPVkSH2al0Yzxj4awJGgM/9U691CeoByf0Ev8ko+Rcz"
    "wKbWGWQuKiVS4BGWAlrTEMpKvKxOHayhY8tLHew5epBeTISsXNqo0lQmVtSYmyCmmfhoD1/tReW3zQJiMCAOxuBuYzHfSmXb2nAb"
    "LrjVbY2eRjoUAZ6hEaBjkD+zjwKM/mhVqjulHNXpPLUpRYPirvN/MSoj755BHFgZffrenScLkaIjAysH2z1lUpm825Xzdjm9Ca0X"
    "YXwngvcxhY2rUiCin8KYsHorRNDM5xhIboJ5/0sU/oJEh7Unvwy6/Z7X6bXhf4P2qNf3+hWd+2xymY+TPCPpTKJZY6MHLBLDNM+J"
    "DKsnM5gDIenfHe2RoNsX+PjzJp76liUBX7pIOS7QSR64WVLwGZhGYlHhKoM1d9AdjEZe20MrqT3o9VujgStlxF8QdRTdKqGu74Bj"
    "nocZ+z956N+dJcmd3Nvhszi01bRN7vuY6UYOl8lttkCbbv6ooNa/EFKH7W6v0/eG/fZo1B8MB233y9Xn9pOQutY53IbTgXOOyu+p"
    "nkrBgmAhJyAL/72R1RqNRh1v0On3gB0HXsfN3v3NfRKy1vor25A1dE7prAgvnctQWvGJWIMPrj53oCecP6bMdy3q+Bzozz8ufIy1"
    "0bMJn4excuEBRblscrQJIyGVrQoevToWw8m7CAqfwi7Z1UsucjvPbmlUA2mmttEaFiOAbzKJwOoXMyx/2EmjsYZxFh42JA9Kpgbj"
    "UoYA5lhV/08EbJcjtJUgF8UrLy4uC21obGinNC1TcTtlku5VxlKeiDXWIpkiMqpEqbA1rRtS9SZV9MbUMxl2FD+AhALA/2p1IoHe"
    "nRDoKXjgee1u82VcTKxUbnfNmR3r7aG/ZKih03JOo7FIs91V4mkWAUo5ewV29axgyrLHsxE/YASn5PpIhZ82kqPGTGXeTa5AgD/W"
    "3ACuHnTptwIJ8GVAVYGlM1AVv3EFOZwgQcEAUAwSK0NKx2UsNSMLP2Mg9LTiBgwNuvTWQTdFkWRgvhwmsTCJ7RloCoYOcQjQ51SY"
    "ampUJRap3uLcU6QJ+CdL0uUhrAHcf4CzBNdSO5qPDiB1POdCIDrREt6XYOQM65KN488i9HZSU6Ggw0t7+CLPTE7SjczOqxlB3IVr"
    "dqEGFS7mi5DJmshRp+28nmHpcMki2mocbcALQWpaKHqU3foQEMVxscLnGXzF+no3CGPMdC+L1RyDFCM0pYkKo4PSHaygLHDpMbd4"
    "rhALeRx+z0FkI6mPE3UKlWyp4B4BbRJa6tFnjOrWTst1awjsOOdAMli1vauVVEWfEnKqKojd8lmIR/0AEslsN+PIPNqgHbcHR1ZA"
    "D6zq1AtkDSVtknSVoUJQmTRMWoZy9SBZ+csNaG+yqYcT1qp4rFRBhJl07wDSZan9gpZTOcZncdR1voQ+StP/cihfjOfVMlwqcLxC"
    "kvq6yc7ShAc+l9k6VEUJ5kKkefIZHI9nknUGtEob3qu9Im+otbpUmoKLB9oamx1S3Tydx3FvUyGeaMnQuZbX8PLJ0mEGuB9A1aV1"
    "yTeoIaXnvBUgFLAcCCNbjp5kd55BIcX8JJ2jMBDFEUea7p1IaaxkPrhqoS93Ts3/CRppzdkXgoSK8aGkU4ceFon65jaPEE8+HRE1"
    "g18UYZTJN4l8DUG0TyoY7IMz73P3PIl4UR74KJVlfYeinpmgWyllPto7qVFF4Gqd9Br8rWewZxdcF2rfOZ2ttwUppt6N4AFWI60b"
    "5HeyiGsHkxpRMknw1TCJUqrDI0DYVMCbdeXSqMZ3AwuOK6BRRhVmzyAWP31hVrQ8RjI+AnFP5jw8aiQLv6KwuZGdZmGQAWDdLOVA"
    "5phu0HmSF2AwtQ/jIYBPUFQ/9dXWJTtUg0g6o1ENb4wEQVWLcKSKVRSC/3169cb99OXo0KJ66Ly/vvltU6pJ4fKCS/ZFTODfU3+1"
    "FoA1LK+OFe1q1G5mSqz4ySdT3NMQUDbFKiBlo8jCNhkaDOMCgcCuP9JWFuFGe3KexnrAGgMlAsv+HjfhchSSlCEO57Jq8asN2PhN"
    "ByykTr/TG1EJxguaJBXvEPdrzypq67ykDo7ZOZ/NOThR7PMNa5QePULTPsAy/QCdSs4OSQuCvRihIaw9QAwRaJeR34uneIzsk0hn"
    "1eoXhKRK9mKKnuBaA3hpB4b2RhsbfOxEhwea/sY8ACFdrQE62KP8UdevnhnvVR+x2ZbulsZR1GdoCByn1RhiF4Rvk8CB8saQmwI6"
    "AW1dfVDzOSuziKgsw6ZEiQBB1RKlVmJ/SoVQuh6FaqqAeKSfhmNVt6XIy63S16G2Abo6e04J5puzXx08saoPjWyqqDJSqdsCgZRd"
    "vr20uBAZTfQz0D4AOdmNQIQ9SpXEdHjFp4dLXu84Se62aqKStBoo+6/sOamFbqpf0SeJxyKbTWY6tqx4BJVRU32PkcbZHEAojYeq"
    "a5HJ8KvxEdW5YMlSuVdI88VNc1tTblDkOR/RBjDijQKUcQI721GLVGMS871LxKvTbzIEEIQ1O6AGXxFPKVYAQAhT8GRv8bTBvSA/"
    "KZ5Q3TL8k6IVUNYcWckGfFFkoLzXEYYCGW3n3cdz9kYAu5FZsjU+VEOGljQn7NZMwThmOUn+YelwyHUh8lPd2Mr6NnHLlN8DXMd8"
    "jPUgVptMU9+169IJMlM6WUVe8xljOmfwam01U38so52NWviKdogx0zCk4NW8127HOf34+tTrOZXy8B11GzpxWNBlgqWMkn4U0ZKb"
    "lZvXZjMwzqZyNcJzJe55wAuttl6bxTTKaDJTzwqaq98E8HCvtyqOdOwNgE6v3ng+XyY50nLsqncAIsMAY3WzWU616VR/Hk9gswim"
    "l5VohK9hDV9d54ynfsSXj6ghAIuU/Zakd+CljaltB3gP33MhKimTUiFlTdPu7f2YFYOOt40ssMHZBgs5HB+P9RPKPKZ46j2mFprm"
    "B1UViznnJWzMjdTGdAxxD0N4rT2CqsUcS1vJiqANckhHIimvhGZJibisD9PtORr67DLPch6VWrLsiLUD8ml0rg/fQwtSOJQnqhGe"
    "gy5Khn1X5MGuR0tXEfYhT7VNg3nKFM1KP5kv8Z1mEwZzJ6y6LfNDBaOwMmUs+Go6Ylld9iWb5fBsFZ050EsY6bx1koaTMEZnKUsT"
    "V/eQacYuuD7tUbv7nPg28CljslQth/SgGzpUHQy97hlBgk4CqhgMViW4kXHpjbVtdqmGgwuvF0D0vgILK8PWtp5hJ6arjqVQ1MHt"
    "WpS/239CAfYKIW6suN5H9T62wloXTtfKHOql06YzXR2cL1dSXYf4wLnJ4wkoJMne5dmuuZXNMJdmtv1hXl7Y/rELszB3CsQ+xmNt"
    "5ZYq9tctiKFwBvJz96XDGejpdbwatobozGXh7XJTJPERmJqBgeLvmPx6KFGpV8QaJu1YtoTUN+jc4xhrC8FW3Ha7qY6N1EFcOitH"
    "aywLkuaL+wW6b2AB85HzK0y2gBXK5xFLpe2csMMb7AmL5swbAOYhq+bLt+b5t3ORXfw6BCHX/G4GWKah3LHBxg/XDnhWqUSlcKf5"
    "RPeiOdeC1Q8xOFs6DtC9XO0qxrDvD57PZYtp6E/xhACGQKhVGIXmaucBeljFE8758r9Y4xSsO3USlRwBHh3tY6kWGbL9GWllZRvE"
    "HKeAehaZUAipbZUuburfijnAPKWdz6NcWaprpZrxMYTpmwHiTwIawd+iY/QwJAT8+BkewSvcDRHfh2D0ocWMag1mX6KD4ooZ5dNW"
    "fJDniLvpPHypgLLnOZ9CKZOna6+iX9Bq98jFgwVbu/oY9VeuJlRreTKNmSLOYh/4k7JkKzCRa7Jg3S1ZsF7bAaMjYeeU2tweUrkM"
    "YxB7ScbZxTL+YR3BlZOTpZYmOoqxN4YecipgLevrXXf0HGZmW24EUxm/oXZyMhVjEbmgmqjipuJAjDyv94xhGa+dTbGnuBR+TvWm"
    "JMC4XANW1qjb7WhEmlyJRXNnpY/nTvg9WFsdiQf0S2kIpzjNTNueg4MNz2F7Lvv4FNQDbJBaj1pHZVPnG5qFcHqtpzJVdZREwNH0"
    "Roz87FNK+ydSFGXiVGdPa9Kuq+VEcup63XZ/+CKVd1RPbUJC7MacRl8AaY0jjKiEse4gOMkxLabjIYaKusDweUr6d0dJXqOnwgvJ"
    "llGpVAWbjyrSAs1hTnzuoan/RMyubdlJ4XMDKxIRo1HPG71kchUMNa9VE+4954Kfp0n4Y1tZSp3tyzVqOkeL4N7MbG/smH9qlETc"
    "R3C4En65izBgu8A274ShvtdpjV7UX1wyr1PDUN/5CquQ2JwY9Are0ZHEu5i7rCFBV8CsdET9UzgDY2SRRPdCHj3MeL56UY4vsrDH"
    "XGF5jqcfQ1ndzSavZoEj/bzq09CXa7ro0KrIfkUEv4hopIaqteBLb+B8Pr45pmDzi2KlnptulJ8l9OB4UKh2OfCPf6fOEJ1jT2x1"
    "ynkHkVl0QtsUva0uclOSERFRSzJmpUUbTgzc3MXuOvFdLQK5eqdLZWHPhN/Xtu3b2vDrCfjvPwBVtNFz6qVM7ZgtAQyxaPiS/yi3"
    "wF8vQr9y+BxPsH/t5VJmWGlZtZmMubTPEdkzPG53SwG2tZktDg7lEt+NIc7jsRldpBmVV9CD/28W1q02REqdC6Qq15C6RAwFZRiT"
    "Z7p4iQDPte2YMwfiLzZZSlCw0uqo6ytrqCPO2tLFVgQwBYupTfxh5bIAhcLDUlXlRKjwXV1hjpwvsG2uDXFfgPXtg4u+3S9ag/2a"
    "T/Q/EutrvZtnwLZBWL8F/DkPMxChH2Kxe5xoDbo0xUi1DCImVxGTBAc6yKPNMT5VtUimsk1J961GXHnVJok6Uz/XhKr+tpCepaVh"
    "nQAKJSyqsat8mRM7q8zS95yxyDr93s71S6yBfS4vkzhXAamjjcg4WKmMBj4yP7Kv4R/U6Rr1oka/ZNWpD/ZwHs4xeCkfqISjruYq"
    "GmsA2VSg0Ec+VH36wu7LDfza2YSF2oLr6+WrmwA0qqWYZ+7QtaT0ksXttfqAfpsOxoZxpeHpw3aORsdmbJZuHlH9O0ETSlFEMAxf"
    "ID7NZCeWW8JMzEzN/WCfg7NJlM/GAAnjhhANrceyr8dq5wNGWmEqm9NkPKajWVSFqs67A7prmUTT9ZT2St3PNMpLmH5R7NLh2dox"
    "u37HuQixdLrxOgoZfTzartzeA5xBx7A36EQ6toddtfpDnTdj4nseFtXRTq8/bMF/nE/U8xm/XRa1ttTRaZ7CHyksY3vN6r+ZHnxt"
    "4BBK9jZKxjx6BRMcYnIlEBFdwqdjaj0TVG/81DvuD7H9kvriyFEdIuXUBHda6+oKJjQ7Lo9ggacguaraRAGGuHVv6RIifcRduL2W"
    "OwUNI9IyXNwUq2hyoeBGxYD4LvoaZVjxmiZ18suY5U80w3AzpPlgYwRgS5Vd5wYbCtPRnsek8KqEWTe4Oq3eE2jv4Uqkf137e22S"
    "70kk2Dlu9f7tSLDnfIhAZprE3q4e/zo6rHj1WFelkCmoTUuwT/PuB2Jo9Oq9gmigxVyTlFQOu+rXWUWPNUPVn5hwMttTD/lWyVHe"
    "SeoESd/rPKNl+qEMYpsM6K0Cu+b217Jf/b7z8fz0EeXdVUTb8DVMYs+y4LidWxBuMFVgvqKSCb2AKkJTn5fMEfIS4Cvbgh9zLXjo"
    "1SAOcFhqrmMKZypo/bMPvfYHzrkIwKn4GAbgi7/C21KiSKRLe9nXLvAvIXsMRD5O4nLpxsskhvbnsyo/+QgGN0UwuIEFg5tiU1sX"
    "JFyCJ5QBmbMwWGDLffHDF9hCGg/6U0Q7nIGBHNi0pAaEyjl4raemJXc8Yx6tVOP08fI2MAi/Jml8A4o3e4Qjcc19kRo/oorqUh2H"
    "Nqxl+RlyHWjkicaQHWUzhXt4hF9fqwOGG1xCqtdQ/qDPm3NakUZvMhexVkrWIwiSRF0JRhe2LQBQ5fsQXtwnqJfw90fO+ZcbE/La"
    "4VjFKx5FXDIK9TsH62rBnXpBwMHTMwovfVBNpRxMpfA93WCi9/ScB9W2tNQoHXA8ZuevP1B9uDrhSAXiEU8nAm/AUGk8VGu5bRRP"
    "Pb7XNs05KU4+Uu8cm8odPL5tUhXta44lYtwjaz72cGLvXw3nz9YYsNZk14RDVKSjZj7vqFsCwpGr9lc011NtoTZ0ZkdV4Y0G7W77"
    "Ee3XNRV5O5aVVGinJMvrYb4TRvVpQP2zua122a+jK64Pm/8iHa1viSdMD2eqs2/SUAtRohrqkd59cj/mHbpm1RPDg7bztzSZwNbf"
    "pomPdyhuKbSoQHildm0PWwivYBUU1z1LxeIBFpyZgWMYp+gTZFBoOa/XbHlVAiUfruTcPbupgld2xZMqYDvOmYjudq1fqYCVTuU9"
    "A0hxAQ9WY49hQKkUuwcAcdVKXFqJqyv+lAlI+3nhuoWa4zToOlciz5BCY/5wX4UKBOv8vgcQi/ezBoksJsEQrpJkbMcQNNHtGXMQ"
    "ePZr6xQRKZaJ86VbM5WB2XNO4RnsgweiIhB0uPVREnVN+xg/T1NMsW0oY92/l0x5AVuLZQmkz18qu1awXhQtdMByMnB4cJ3g3q2p"
    "kcX6RQp0G0VKOcvPHy/s5T3dVtcise98mMUh02B5l2Qict4lktI74W7csbK6/3EIfdCNeRJiH10RPRg4H1IsBIGXJNQlMkOT8v/j"
    "73lq1/fEXn8b9obOAUXgFO18VBeENl6FMhbL5uub6yuHXZ2df45DTOHyyGGnM/4HXt+XhjPBvoD4TY4OHNvniTUrN6tVptVn2ukH"
    "1ZhWX8l64HnKvLXnRCjcba4rpbiFWhFrnJ6d07KOqutiDfireS24n/h3RxTeWF3oCYuwepH9nlA3HKx0Obtpgm3A6c5yh934aTjH"
    "q1Pef8AXfL45NclPnBDB9OnLgdNut/R/dkmVeF61/23HVjoc4D7wSIy6T8TR10wBOCv9MOVcNQun3iDkpja/NcOg2W31O91O11OH"
    "zrD0PaXb101Kn25V5+qylICg53ICiRuP/bx2ya9awi+6ofdP7eM2G6sOLnQ0idld2BGtFtM9XvTlJg6Vp3C9C/Y9T3Q5kdomBb/M"
    "3VknDO8KVV3CQ796pYrEDgfKB5f6MdVsBh+JzN2G2NLMVPBX5nYqfmCtNoQgosiqAhjElkC4HBUtc7UvZ/ogXRDppBZSP3WOPQuj"
    "LMmQN1S0AU3on9pDbwU+WEwLXpUi5fV85TBLjqwB1Hm0G1FuhP0biitR+F+Yx6g0yF6hV/jNFIMii1PoDjXk5Kl4gKKygqQkXray"
    "yKZNI0hGWpCshiyx6y8JQoDAZJKKCUASiLw6xv5gJMeZiP0p+kilHy2P6Zgn3tRIL1XTH5yuDAxU+qpcHiXnqmWvufe232+pw3UB"
    "BYYkLM3r9L2dGfzBaqYDvUtANLE4DaYl/8yuvt5cVCCFZ+WAYiYYrWaKJw/qURscnNNkup5GEjXrk6cLGVWyf2FpRlfRbrVMBrm/"
    "skR9waK97chsWhaAXgtNvPPoJ4DbcUH2uu2jw3K83fG49Z+6YQPKE3UbEkHgJ6+N4kY/pUZ3j3v/ecwuMamKWdLrq1fFQlR3KD/B"
    "uI5v85UoLZSIUFdAak4t2PmBMI002nDYerjbR5hFomrT6FOcNznyn6bcBuzqCLjh5sJhZsC5aeakOhsEsK40kodsknKJPiyw5S38"
    "i2eED5wD9SIT4NKNtxBW+KRKm2Vrh6x5G4iGKJdr3gfeOfw1mwl54Pzvf/y907pkb8+uMfRDhF0kgk8I4J9vXh051/XfnI7SC9QR"
    "rE25ZeKItgpV4iFYEPEwzvYk2RRawixctQ+Jiiy55dCS1/TaRU+SIAFUC1nry0gna12VUqVdu64BrUsSuFmh/pUtId0CIH5hdsmS"
    "h2SIlTjDw0jzAiO3uhM7OyyO+CIwy1xgzvqW8G5WpLgBcadvJjHpFwXLQyRpjtROJXaaDJyNyFavsDh29CliRTyKZHiUxKqtH2AU"
    "2QhnVvd8401riO67GLTrN4qVf8slZYbpXhOcCEnE3FomC6BZDvKej4MMwa+l6gdZZC1oGti5asEjMD4sZumyUM5u6xcwwnxfry8u"
    "nH/8vdtTbGFNlIYygP7xd69XXOtmGWQHfWE5hq6kbw+PbPs429zy7OxcKevCOqwGasb6WlFVEGKIqWh14g9G8bATtRbBMKlZegSD"
    "Upqf+ljZi5QNZA4rBlbtGgHVKw/hF9JldofEiOrGVNtwyJ5xBC6+D5NcFiIbDKnZYWF37MT5dHvqLpwvLbdjRUsJkuWNlpti4hrh"
    "pSordIgYnx3SDi3K9S7pGDEY4MClgLqxKB3+04eDkChm1twLYz/KgxpYcGIb+QX2/mit/7hcfPMQgyKv/T/DKXCT"
)
PREVIOUS_SHA256 = "289f8081deb851014169cbf830e7ab055338ee06c3cbfa21abec5c10e835b292"

_prev = zlib.decompress(base64.b64decode(PREVIOUS_RELEASE_B64))
if hashlib.sha256(_prev).hexdigest() != PREVIOUS_SHA256:
    raise SystemExit("build_deals.py: the embedded previous release is damaged")
base_rows = list(csv.DictReader(io.StringIO(_prev.decode("utf-8"), newline="")))

# ======================================================================
# v3 release schema: row_type, split value columns, source_type, archive_url
# ======================================================================
ARCHIVE_CACHE = HERE / "archive_urls.json"   # source_url -> Wayback snapshot URL ("" = none found)
OUT_CSV = HERE / "deals.csv"
OUT_JSON = HERE / "deals.json"

NEW_COLS = ("deal_id,row_type,brand_partner,category,property_type,league_or_property,team_or_athletes,"
            "placement_or_rights,total_value_usd,annual_value_usd,value_as_stated,value_basis,deal_duration,"
            "start_year,end_year,status,source_name,source_type,source_url,archive_url,last_verified,notes").split(",")

BENCHMARK_IDS = {"WF-079"}   # SponsorUnited aggregate estimate for all WNBA teams

# Value split. Only figures the source states are entered. Nothing is converted,
# averaged, or divided by the number of years.
#   total_value_usd / annual_value_usd: plain USD numbers, blank otherwise
#   value_as_stated: the value wording as recorded from the source
VALUES = {
    # GlobalData model for the 2025 season, "$5.68M a season" (single-season estimate)
    "WF-063": {"annual_value_usd": "5680000", "value_as_stated": "$5.68M a season (GlobalData model, 2025 season)"},
    # GlobalData model for the 2025 season, "$3.05M a season" (single-season estimate)
    "WF-064": {"annual_value_usd": "3050000", "value_as_stated": "$3.05M a season (GlobalData model, 2025 season)"},
    # ESPN source: about $2.2 billion over 11 years, about $200 million a year
    "WF-078": {"total_value_usd": "2200000000", "annual_value_usd": "200000000",
               "value_as_stated": "about $2.2 billion over 11 years, about $200 million a year (reported)"},
    # SponsorUnited: estimated WNBA team sponsorship spending, 2026 season (single-season estimate)
    "WF-079": {"annual_value_usd": "136100000", "value_as_stated": "$136.1 million, 2026 season (SponsorUnited estimate)"},
    # Barclays: 'more than £30 million' over 2022-2025, in GBP
    "WF-080": {"value_as_stated": "more than £30 million over 2022-2025 (GBP)"},
    # BBC Sport: '£45m', 'in the region of £15m a year', in GBP
    "WF-081": {"value_as_stated": "£45m, in the region of £15m a year (GBP, reported)"},
}

SOURCE_TYPES = ["League or team release", "Brand release", "Partner page", "Trade press", "Research firm", "Social media post", "Venue release", "Other"]

def source_type(r):
    n = r["source_name"]; u = r["source_url"]
    if "SponsorUnited" in n:
        return "Research firm"
    if "linkedin.com" in u:
        return "Social media post"
    if "chasecenter.com" in u:
        return "Venue release"
    if "partners page" in n and "trade press" not in n:
        return "Partner page"
    if "trade press" in n or n.startswith(("ESPN", "BBC Sport")):
        return "Trade press"
    if "OurSports Central (copy of" in n:
        return "League or team release"
    if "(league release)" in n or "(team release)" in n:
        return "League or team release"
    if any(k in n for k in ("company blog", "company release", "company news", "investor release", "newsroom",
                            "press release", "brand site", "PR Newswire", "(release)")):
        return "Brand release"
    return "Other"


# WF-079 benchmark: the $136.1 million 2026 figure was confirmed on SponsorUnited's
# public report page on Dec 23, 2026, so that page is the source link.
SOURCE_OVERRIDES = {
    "WF-079": {
        "source_url": "https://wnba-nwsl-2026-report.go.sponsorunited.com",
        # The report page lists estimates for its top brands (for example Albert $6.8M, AT&T $4.4M).
        "notes": ("SponsorUnited (Dec 15, 2026) estimates WNBA team sponsorship spending at $136.1 million in 2026, "
                  "up 30.0% year over year; NWSL $122.2 million, up 34.5%. Modeled SPND estimates, not contract "
                  "disclosures. The report also lists estimates for some brands; this tracker does not add them as deals."),
    },
}
for r in base_rows:
    r.update(SOURCE_OVERRIDES.get(r["deal_id"], {}))

archive = json.loads(ARCHIVE_CACHE.read_text(encoding="utf-8")) if ARCHIVE_CACHE.exists() else {}

out_rows = []
for r in base_rows:
    o = dict(r)
    o["row_type"] = "benchmark" if r["deal_id"] in BENCHMARK_IDS else "deal"
    v = VALUES.get(r["deal_id"], {})
    o["total_value_usd"] = v.get("total_value_usd", "")
    o["annual_value_usd"] = v.get("annual_value_usd", "")
    o["value_as_stated"] = v.get("value_as_stated", "")
    if r["known_value_usd"] == "Undisclosed":
        assert not v, r["deal_id"]
    else:
        assert v, ("valued row without a split", r["deal_id"])
    o["deal_duration"] = "Multi-year" if r["deal_duration"] == "Multiyear" else r["deal_duration"]
    o["source_type"] = source_type(r)
    snap = archive.get(r["source_url"], "")
    o["archive_url"] = snap.replace("http://web.archive.org/", "https://web.archive.org/") if snap else ""
    o["notes"] = r["notes"].replace("known_value_usd carries the GBP figure as disclosed",
                                    "value_as_stated carries the GBP figure as disclosed")
    out_rows.append({c: o[c] for c in NEW_COLS})

# Dec. 30, 2026 expansion: independently verified 2026-season team partnerships.
# Stable IDs are assigned in the evidence manifest; do not reorder/reassign IDs.
expansion = HERE / "research" / "wnba-2026-expansion.tsv"
with expansion.open(encoding="utf-8", newline="") as f:
    for e in csv.DictReader(f, delimiter="\t"):
        import urllib.parse
        host = urllib.parse.urlparse(e["source_url"]).netloc
        snap = archive.get(e["source_url"], "")
        o = {
            "deal_id": e["deal_id"], "row_type": "deal",
            "brand_partner": e["brand"], "category": e["category"],
            "property_type": "Team Sponsorship",
            "league_or_property": "WNBA", "team_or_athletes": e["team"],
            "placement_or_rights": e["role"], "total_value_usd": "",
            "annual_value_usd": "", "value_as_stated": "",
            "value_basis": "Undisclosed", "deal_duration": e["term"],
            "start_year": e["start"], "end_year": e["end"], "status": "Active",
            "source_name": host, "source_type": e["source_type"],
            "source_url": e["source_url"],
            "archive_url": snap.replace("http://web.archive.org/", "https://web.archive.org/") if snap else "",
            "last_verified": "2026-12-30",
            "notes": "Announcement: " + e["announcement"] + ". Verified for the 2026 season. " + e["notes"],
        }
        assert o["deal_id"] not in {r["deal_id"] for r in out_rows}, o["deal_id"]
        out_rows.append({c: o[c] for c in NEW_COLS})

with open(OUT_CSV, "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=NEW_COLS, quoting=csv.QUOTE_MINIMAL)
    w.writeheader(); w.writerows(out_rows)

NUM = {"total_value_usd", "annual_value_usd"}
NULLABLE = NUM | {"value_as_stated", "archive_url"}
def jval(c, s):
    if c in NUM:
        return int(s) if s else None
    if c in NULLABLE and s == "":
        return None
    return s
with open(OUT_JSON, "w", encoding="utf-8") as f:
    json.dump([{c: jval(c, r[c]) for c in NEW_COLS} for r in out_rows], f, ensure_ascii=False, indent=2)
    f.write("\n")

print(len(out_rows), "rows;", sum(r["row_type"] == "deal" for r in out_rows), "deals;",
      sum(r["row_type"] == "benchmark" for r in out_rows), "benchmark;",
      sum(bool(r["archive_url"]) for r in out_rows), "rows with archive links")
