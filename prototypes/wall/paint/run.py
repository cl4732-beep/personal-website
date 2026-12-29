import sys,importlib,pickle,time
from brush import *
def go(n):
    t=time.time();m=importlib.import_module('s_'+n);st,w,h=m.painting();pickle.dump((st,(w,h)),open('v2-%s.pkl'%n,'wb'));Image.fromarray(show(preview(st,w,h,1000))).save('../shots/v-%s.png'%n);return n,len(st),[sum(s[0]==i for s in st) for i in range(5)],round(time.time()-t,1)
if __name__=='__main__':
    from multiprocessing import Pool
    with Pool(4) as p:
        for r in p.imap_unordered(go,sys.argv[1:]): print(r)
