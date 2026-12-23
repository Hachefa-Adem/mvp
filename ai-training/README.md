# CITY isolated ML training

This directory is isolated training work, not runtime code.

The initial data source is NYC 311 Open Data (Socrata dataset `erm2-nwe9`), downloaded through the public API. It is used to train text models for the CITY category taxonomy and a priority proxy.

Important: NYC 311 records do not contain CITY-validated urgency labels. Priority labels are assigned by documented keyword heuristics; the resulting model is not a validated real-world emergency classifier. Replace these proxy labels with CITY administrator-confirmed outcomes before production use.
